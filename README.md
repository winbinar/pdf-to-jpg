# PDF to JPG Converter

A powerful, high-performance web application to convert PDF documents into high-quality JPG images. This tool works entirely in your browser, ensuring your files never leave your computer.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Version](https://img.shields.io/badge/version-1.0.0-green.svg)

## ✨ Key Features

- **🚀 100% Client-Side**: All processing is done locally in your browser. No files are uploaded to any server, ensuring maximum privacy and security.
- **📄 Multi-page Support**: Easily convert multi-page PDF documents.
- **🖼️ High Quality**: Adjustable JPG quality and scale options (up to 4x Ultra resolution).
- **🎨 Vector & Raster Ready**: Intelligent detection and support for both vector-based and raster-based PDF files.
- **📦 ZIP Export**: Download all converted pages as a single, organized ZIP archive.
- **🛠️ Custom Naming**: Choose between original filename, page numbers, or timestamps for your output images.
- **🔍 Live Preview**: Quality and scale changes are previewed instantly.

## 🛠️ Technology Stack

- **HTML5 / CSS3**: Modern, responsive UI with Glassmorphism effects.
- **JavaScript**: Pure Vanilla JS for core logic.
- **[PDF.js](https://mozilla.github.io/pdf.js/)**: Mozilla's powerful library for parsing and rendering PDFs.
- **[JSZip](https://stuk.github.io/jszip/)**: For creating ZIP archives on the fly.
- **[FileSaver.js](https://github.com/eligrey/FileSaver.js/)**: For seamless file downloads.

## 🚀 How to Use

1.  **Upload**: Drag and drop your PDF file into the upload zone or click to select a file.
2.  **Adjust Settings**:
    -   Set the **JPG Quality** (0.1 to 1.0).
    -   Select the **Scale** (from 1x Original to 4x Ultra).
    -   Choose the **Naming Format** for your files.
3.  **Select Pages**: By default, the first 20 pages are previewed. You can select specific pages or convert the entire document.
4.  **Convert**:
    -   Click **Convert all pages to ZIP** to get everything in one file.
    -   Click **Convert selected** to only download the pages you've checked.

## 💻 Local Setup

Since this is a static web application, you don't need to install anything.

1.  Clone the repository:
    ```bash
    git clone https://github.com/yourusername/pdf-to-jpg.git
    ```
2.  Open `index.html` in any modern web browser.
    *Note: Some features may require a local server (like Live Server in VS Code) due to CORS policies with external workers.*

## 🔒 Privacy & Security

Your privacy is our priority. This application does not have a backend. All PDF processing and image generation happen within your browser's memory. No data is transmitted to external servers.

---

Created with ❤️ for fast and secure PDF processing.
