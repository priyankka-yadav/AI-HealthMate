from __future__ import annotations
import json, time, hashlib, shutil, sys
from datetime import datetime
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, balanced_accuracy_score, classification_report, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.multiclass import OneVsRestClassifier
from sklearn.preprocessing import LabelEncoder

ROOT=Path(__file__).resolve().parent.parent
V2=ROOT/'models'/'v2'; OUT=ROOT/'models'/'v3'
DATA=ROOT/'data'/'cleaned_dataset'/'cleaned_disease_symptom_dataset.csv'
SEED=42

def scores(model,X):
    cols=[]
    for est in model.estimators_:
        pos=np.flatnonzero(np.asarray(est.classes_)==1)
        if len(pos)!=1: raise RuntimeError('Unexpected OvR positive class.')
        cols.append(est.predict_proba(X)[:,pos[0]])
    return np.column_stack(cols)

def metrics(y,s):
    pred=s.argmax(axis=1); ranks=np.argsort(-s,axis=1,kind='stable')
    return {'top1_accuracy':float(accuracy_score(y,pred)), 'top3_accuracy':float(np.mean(np.any(ranks[:,:3]==y[:,None],axis=1))), 'top5_accuracy':float(np.mean(np.any(ranks[:,:5]==y[:,None],axis=1))), 'macro_precision':float(precision_score(y,pred,average='macro',zero_division=0)), 'macro_recall':float(recall_score(y,pred,average='macro',zero_division=0)), 'macro_f1':float(f1_score(y,pred,average='macro',zero_division=0)), 'weighted_f1':float(f1_score(y,pred,average='weighted',zero_division=0))}

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    df=pd.read_csv(DATA)
    symptoms=(V2/'symptom_list.txt').read_text(encoding='utf-8').splitlines()
    if symptoms != [c for c in df.columns if c!='diseases'] or len(symptoms)!=377: raise ValueError('Symptom schema/order mismatch')
    encoder=LabelEncoder().fit(df.diseases.astype(str)); y=encoder.transform(df.diseases.astype(str)); X=df[symptoms].to_numpy(dtype=np.float32)
    v2enc=joblib.load(V2/'label_encoder.pkl')
    if not np.array_equal(encoder.classes_,v2enc.classes_): raise ValueError('v2 encoder order mismatch')
    split=np.load(V2/'split_indices.npz'); tr,va,te=(split[k] for k in ('train','validation','test'))
    # Verify exact feature pattern groups remain disjoint.
    packed=[bytes(np.packbits(row.astype(np.uint8),bitorder='little')) for row in X]
    group=pd.factorize(pd.Series(packed,dtype=object),sort=True)[0]
    sets=[set(group[idx]) for idx in (tr,va,te)]
    if any(sets[i]&sets[j] for i in range(3) for j in range(i+1,3)): raise ValueError('Grouped partitions overlap')
    baseline=json.loads((V2/'grouped_logistic_evaluation.json').read_text(encoding='utf-8'))
    base_val=baseline['validation_metrics']; min_macro=base_val['f1']['macro']-0.015
    configs=[
      {'name':'C_0.25_balanced','C':0.25,'class_weight':'balanced'},
      {'name':'C_2_balanced','C':2.0,'class_weight':'balanced'},
      {'name':'C_1_unweighted','C':1.0,'class_weight':None},
    ]
    candidates=[]
    for cfg in configs:
        print(f"Tuning {cfg['name']} on training partition…",flush=True); start=time.perf_counter()
        m=OneVsRestClassifier(LogisticRegression(solver='lbfgs',penalty='l2',C=cfg['C'],class_weight=cfg['class_weight'],max_iter=400,random_state=SEED),n_jobs=8)
        m.fit(X[tr],y[tr]); fit_s=time.perf_counter()-start
        vm=metrics(y[va],scores(m,X[va])); cfgout={**cfg,'validation_metrics':vm,'fit_seconds':fit_s}
        candidates.append(cfgout); print(json.dumps(cfgout),flush=True)
    eligible=[c for c in candidates if c['validation_metrics']['macro_f1']>=min_macro]
    pool=eligible or candidates
    selected=max(pool,key=lambda c:(c['validation_metrics']['top1_accuracy'],c['validation_metrics']['macro_f1']))
    print(f"Selected {selected['name']} using validation only; fitting final training+validation candidate.",flush=True)
    final=OneVsRestClassifier(LogisticRegression(solver='lbfgs',penalty='l2',C=selected['C'],class_weight=selected['class_weight'],max_iter=400,random_state=SEED),n_jobs=8)
    start=time.perf_counter(); final.fit(X[np.concatenate([tr,va])],y[np.concatenate([tr,va])]); fit_s=time.perf_counter()-start
    model_path=OUT/'disease_prediction_model.pkl'; encoder_path=OUT/'label_encoder.pkl'; feat_path=OUT/'symptom_list.txt'
    joblib.dump(final,model_path,compress=3); joblib.dump(encoder,encoder_path); shutil.copyfile(V2/'symptom_list.txt',feat_path)
    # The untouched grouped test is scored once, after configuration selection and final fitting.
    print('Scoring untouched grouped test once…',flush=True)
    s=scores(final,X[te]); test_metrics=metrics(y[te],s); pred=s.argmax(axis=1)
    labels=np.arange(len(encoder.classes_)); cm=confusion_matrix(y[te],pred,labels=labels)
    rep=classification_report(y[te],pred,labels=labels,target_names=encoder.classes_,output_dict=True,zero_division=0)
    per_class=[{'class_id':int(i),'disease':str(name),'precision':float(rep[str(name)]['precision']),'recall':float(rep[str(name)]['recall']),'f1':float(rep[str(name)]['f1-score']),'support':int(rep[str(name)]['support'])} for i,name in enumerate(encoder.classes_)]
    v2test=baseline['test_metrics']
    result={'generated_at':datetime.now().astimezone().isoformat(),'model':{'type':'OneVsRest LogisticRegression','artifact':str(model_path.relative_to(ROOT)),'parameters':final.estimator.get_params(deep=False),'classes':len(encoder.classes_),'features':len(symptoms),'fit_seconds':fit_s,'score_method':'per-estimator positive-class predict_proba used for class ranking; not calibrated probabilities'},'data':{'path':str(DATA.relative_to(ROOT)),'rows':len(df),'sha256':hashlib.sha256(DATA.read_bytes()).hexdigest(),'external_data_added':False,'record_level_provenance':'not supplied'},'split':{'source':'models/v2/split_indices.npz','grouping':'exact packed symptom-vector patterns','train_samples':len(tr),'validation_samples':len(va),'final_fit_samples':len(tr)+len(va),'untouched_test_samples':len(te),'group_overlap':False,'classes':len(encoder.classes_)},'selection':{'candidate_runs':candidates,'rule':'maximize validation Top-1 among candidates whose validation macro F1 is no more than 1.5 percentage points below v2 validation macro F1; break ties by macro F1','v2_validation_macro_f1':base_val['f1']['macro'],'minimum_eligible_macro_f1':min_macro,'selected_candidate':selected['name']},'test_metrics':test_metrics,'v2_test_metrics':{'top1_accuracy':v2test['accuracy_top1'],'top3_accuracy':v2test['top3_accuracy'],'top5_accuracy':v2test['top5_accuracy'],'macro_precision':v2test['precision']['macro'],'macro_recall':v2test['recall']['macro'],'macro_f1':v2test['f1']['macro'],'weighted_f1':v2test['f1']['weighted']},'comparison_delta_v3_minus_v2':{k:test_metrics[k]-v for k,v in {'top1_accuracy':v2test['accuracy_top1'],'top3_accuracy':v2test['top3_accuracy'],'top5_accuracy':v2test['top5_accuracy'],'macro_precision':v2test['precision']['macro'],'macro_recall':v2test['recall']['macro'],'macro_f1':v2test['f1']['macro'],'weighted_f1':v2test['f1']['weighted']}.items()},'per_class_recall':[{k:r[k] for k in ('disease','recall','support')} for r in per_class],'per_class_metrics':per_class,'confusion_matrix_labels':encoder.classes_.tolist(),'confusion_matrix_actual_rows_predicted_columns':cm.tolist(),'active_production_model_replaced':False,'limits':['The v2 grouped test split was reserved and scored once for this final candidate.','External data not added: no independently verified source with sufficiently compatible provenance, license, and label/schema mapping was available in the completed source audit.','Scores are not calibrated medical probabilities; no patient identifiers are present for patient-level grouping.']}
    (OUT/'evaluation_results.json').write_text(json.dumps(result,indent=2,ensure_ascii=False),encoding='utf-8')
    config={'model':'OneVsRestClassifier(LogisticRegression)','selected_candidate':selected,'final_fit_partition':'original grouped train + validation only','test_used_for_tuning':False,'parameters':final.estimator.get_params(deep=False),'features':{'count':len(symptoms),'order_file':'models/v3/symptom_list.txt','source':'exact copy of v2 ordered feature names'},'classes':{'count':len(encoder.classes_),'encoder':'models/v3/label_encoder.pkl','order_matches_v2':True},'partition_file':'models/v2/split_indices.npz','group_isolation':'exact symptom vector groups; verified pairwise disjoint','active_production_model_replaced':False}
    (OUT/'training_config.json').write_text(json.dumps(config,indent=2),encoding='utf-8')
    # Human-readable report includes full confusion matrix and per-class recall, alongside comparison.
    lines=['DISEASE PREDICTION V3 — FINAL GROUPED EVALUATION',f"Generated: {result['generated_at']}",f"Selected validation candidate: {selected['name']}",f"Final training samples: {len(tr)+len(va):,}; untouched test samples: {len(te):,}",f"Diseases: {len(encoder.classes_)}; symptoms: {len(symptoms)}",'', 'V3 TEST METRICS']
    lines += [f"{k}: {v:.6f} ({v*100:.3f}%)" if 'accuracy' in k or k.startswith('macro_') or k=='weighted_f1' else f'{k}: {v:.6f}' for k,v in test_metrics.items()]
    lines += ['', 'V2 TEST COMPARISON']
    for k,v in result['v2_test_metrics'].items(): lines.append(f"{k}: {v:.6f}; v3-v2 delta: {result['comparison_delta_v3_minus_v2'][k]:+.6f}")
    lines += ['', 'PER-CLASS RECALL']+[f"{r['disease']}: {r['recall']:.6f} (support {r['support']})" for r in per_class]
    lines += ['', 'CONFUSION MATRIX (rows=actual, columns=predicted; label order follows encoder)']
    lines.append('disease_labels='+json.dumps(encoder.classes_.tolist(),ensure_ascii=False)); lines.append(json.dumps(cm.tolist()))
    lines += ['', 'VALIDATION CANDIDATES']+[json.dumps(c,ensure_ascii=False) for c in candidates]
    lines += ['', 'LIMITATIONS']+['- '+x for x in result['limits']]
    (OUT/'evaluation_report.txt').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    meta={'model_type':'OneVsRest Logistic Regression','classes':len(encoder.classes_),'features':len(symptoms),'artifact':model_path.name,'label_encoder':encoder_path.name,'feature_list':feat_path.name,'training_config':config,'test_metrics':test_metrics,'test_scores_are_calibrated':False,'active_model_replaced':False,'evaluation_results':'evaluation_results.json'}
    (OUT/'metadata.json').write_text(json.dumps(meta,indent=2),encoding='utf-8')
    print('FINAL_TEST_METRICS='+json.dumps(test_metrics),flush=True)
    print('V2_TEST_METRICS='+json.dumps(result['v2_test_metrics']),flush=True)
    print('V3_ARTIFACTS='+str(OUT),flush=True)

if __name__=='__main__': main()
