import os
from threading import Lock


_reader = None
_reader_lock = Lock()


def _get_reader():
    """Initialize EasyOCR once per API process, including concurrent first requests."""
    global _reader
    if _reader is None:
        with _reader_lock:
            if _reader is None:
                import easyocr

                # Production images can bake weights into a known directory;
                # local development keeps EasyOCR's standard cache behavior.
                model_dir = os.getenv("EASYOCR_MODEL_DIR")
                reader_options = {"model_storage_directory": model_dir} if model_dir else {}
                _reader = easyocr.Reader(["en"], **reader_options)
    return _reader


def extract_text_from_image(image_path):
    """
    Extract text from a medical report image using EasyOCR.
    """

    # Bounding boxes and confidence scores are unused by this pipeline. Asking
    # EasyOCR for text only avoids building and transferring those structures
    # while keeping the same recognition model and text ordering.
    results = _get_reader().readtext(image_path, detail=0)
    return "\n".join(results) + ("\n" if results else "")


if __name__ == "__main__":
    image_path = input("Enter image path: ")

    text = extract_text_from_image(image_path)

    print("\n========== OCR EXTRACTED TEXT ==========\n")
    print(text)
