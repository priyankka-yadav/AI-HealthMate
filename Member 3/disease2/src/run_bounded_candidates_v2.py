"""Resource-bounded validation-only follow-up for tree/boosting candidates."""
from __future__ import annotations
import json, tempfile, time, warnings
from pathlib import Path
import joblib, numpy as np, pandas as pd
from sklearn.ensemble import RandomForestClassifier, ExtraTreesClassifier
from sklearn.metrics import accuracy_score, balanced_accuracy_score, precision_score, recall_score, f1_score, matthews_corrcoef, cohen_kappa_score, hamming_loss

ROOT=Path(__file__).resolve().parent.parent; OUT=ROOT/'models'/'v2'; DATA=ROOT/'data'/'cleaned_dataset'/'cleaned_disease_symptom_dataset.csv'

def scores(model,X):
 if hasattr(model,'estimators_') and len(model.estimators_)==413 and hasattr(model.estimators_[0],'predict_proba'):
  return np.column_stack([est.predict_proba(X)[:,int(np.flatnonzero(est.classes_==1)[0])] for est in model.estimators_])
 s=np.asarray(model.predict_proba(X)); cl=np.asarray(model.classes_).astype(int)
 if not np.array_equal(cl,np.arange(413)): raise ValueError('Class mapping mismatch')
 return s

def metric(y,s):
 p=s.argmax(1); o=np.argsort(-s,axis=1,kind='stable')
 return {'accuracy_top1':float(accuracy_score(y,p)),'balanced_accuracy':float(balanced_accuracy_score(y,p)),'top3_accuracy':float(np.mean(np.any(o[:,:3]==y[:,None],axis=1))),'top5_accuracy':float(np.mean(np.any(o[:,:5]==y[:,None],axis=1))), 'precision':{a:float(precision_score(y,p,average=a,zero_division=0)) for a in ('macro','micro','weighted')},'recall':{a:float(recall_score(y,p,average=a,zero_division=0)) for a in ('macro','micro','weighted')},'f1':{a:float(f1_score(y,p,average=a,zero_division=0)) for a in ('macro','micro','weighted')},'mcc':float(matthews_corrcoef(y,p)),'cohen_kappa':float(cohen_kappa_score(y,p)),'hamming_loss':float(hamming_loss(y,p))}

def main():
 df=pd.read_csv(DATA); feats=(OUT/'symptom_list.txt').read_text(encoding='utf-8').splitlines(); X=df[feats].to_numpy(np.float32); y=joblib.load(OUT/'label_encoder.pkl').transform(df.diseases.astype(str)); z=np.load(OUT/'split_indices.npz'); tr,va,te=z['train'],z['validation'],z['test']; Xt,Xv,ytr,yv=X[tr],X[va],y[tr],y[va]
 models=[]
 models.append(('random_forest_bounded',RandomForestClassifier(n_estimators=40,max_depth=12,min_samples_leaf=3,max_features='sqrt',class_weight='balanced_subsample',n_jobs=2,random_state=42),{'n_estimators':40,'max_depth':12,'min_samples_leaf':3,'max_features':'sqrt','n_jobs':2}))
 models.append(('extra_trees_bounded',ExtraTreesClassifier(n_estimators=60,max_depth=16,min_samples_leaf=2,max_features='sqrt',class_weight='balanced',n_jobs=2,random_state=42),{'n_estimators':60,'max_depth':16,'min_samples_leaf':2,'max_features':'sqrt','n_jobs':2}))
 from catboost import CatBoostClassifier
 models.append(('catboost_bounded',CatBoostClassifier(iterations=6,depth=4,learning_rate=.1,loss_function='MultiClass',thread_count=2,random_seed=42,verbose=False,allow_writing_files=False),{'iterations':6,'depth':4,'learning_rate':.1,'thread_count':2}))
 from lightgbm import LGBMClassifier, early_stopping, log_evaluation
 models.append(('lightgbm_bounded',LGBMClassifier(n_estimators=5,objective='multiclass',num_class=413,learning_rate=.1,num_leaves=15,max_depth=12,class_weight='balanced',n_jobs=2,random_state=42,verbosity=-1),{'n_estimators':5,'num_leaves':15,'max_depth':12,'n_jobs':2}))
 results=[]
 with tempfile.TemporaryDirectory(prefix='disease2_bounded_') as d:
  temp=Path(d)
  for name,m,params in models:
   print('[fit]',name,flush=True); t=time.perf_counter()
   try:
    kw={}
    if name.startswith('catboost'):kw={'eval_set':(Xv,yv),'early_stopping_rounds':2,'verbose':False}
    elif name.startswith('lightgbm'):kw={'eval_set':[(Xv,yv)],'callbacks':[early_stopping(2,verbose=False),log_evaluation(0)]}
    with warnings.catch_warnings(record=True) as ws:
     warnings.simplefilter('always');m.fit(Xt,ytr,**kw)
    fit=time.perf_counter()-t;t0=time.perf_counter(); sc=scores(m,Xv); ms=metric(yv,sc); scoretime=time.perf_counter()-t0
    path=temp/(name+'.joblib');joblib.dump(m,path,compress=3)
    results.append({'name':name,'status':'completed','parameters':params,'fit_seconds':fit,'validation_score_seconds':scoretime,'serialized_model_bytes':path.stat().st_size,'validation_metrics':ms,'warnings':[str(w.message) for w in ws[:5]]})
    print('[done]',name,'top1',ms['accuracy_top1'],'macro_f1',ms['f1']['macro'],'seconds',round(fit,1),flush=True)
   except Exception as e:
    results.append({'name':name,'status':'failed','reason':repr(e)});print('[failed]',name,repr(e),flush=True)
  (OUT/'algorithm_comparison_bounded.json').write_text(json.dumps(results,indent=2),encoding='utf-8')
 print('Saved',OUT/'algorithm_comparison_bounded.json',flush=True)

if __name__=='__main__':main()
