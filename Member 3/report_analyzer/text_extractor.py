def extract_text_from_pdf(pdf_path):
    """
    Extract text directly from a digital PDF.
    """

    # Import only for PDF processing so text and image analysis do not need
    # PyMuPDF merely to import the complete analyzer module.
    import pymupdf

    with pymupdf.open(pdf_path) as document:
        return "".join(page.get_text() for page in document)


if __name__ == "__main__":
    pdf_path = input("Enter PDF path: ")

    text = extract_text_from_pdf(pdf_path)

    print("\n========== EXTRACTED TEXT ==========\n")
    print(text)
