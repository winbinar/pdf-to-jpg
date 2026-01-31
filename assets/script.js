// Инициализация переменных
let pdfDocument = null;
let pdfFile = null;
let pdfType = 'unknown';
let selectedPages = new Set();

// Настройки по умолчанию
const settings = {
    quality: 0.9,
    scale: 1,
    naming: 'page'
};

// Настройка PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// Элементы DOM
const dropZone = document.getElementById('dropZone');
const pdfInput = document.getElementById('pdfInput');
const previewSection = document.getElementById('previewSection');
const settingsSection = document.getElementById('settings');
const progressContainer = document.getElementById('progressContainer');
const errorMessage = document.getElementById('errorMessage');

// Обработчики событий для загрузки файла
dropZone.addEventListener('click', () => pdfInput.click());
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === 'application/pdf') {
        handlePDFFile(files[0]);
    } else {
        showError('Пожалуйста, загрузите PDF файл');
    }
});

pdfInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handlePDFFile(e.target.files[0]);
    }
});

// Обработчики для кнопок конвертации
document.getElementById('convertAllBtn').addEventListener('click', () => {
    if (!pdfDocument) return;
    selectedPages.clear();
    for (let i = 1; i <= pdfDocument.numPages; i++) {
        selectedPages.add(i);
    }
    convertPDFToJPG();
});

document.getElementById('convertSelectedBtn').addEventListener('click', () => {
    if (!pdfDocument) return;
    if (selectedPages.size === 0) {
        showError('Выберите хотя бы одну страницу для конвертации');
        return;
    }
    convertPDFToJPG();
});

// Настройки
document.getElementById('qualityRange').addEventListener('input', (e) => {
    settings.quality = parseFloat(e.target.value);
    document.getElementById('qualityValue').textContent = settings.quality;
    debouncedReprocess();
});

document.getElementById('scaleSelect').addEventListener('change', (e) => {
    settings.scale = parseFloat(e.target.value);
    debouncedReprocess();
});

document.getElementById('namingSelect').addEventListener('change', (e) => {
    settings.naming = e.target.value;
    debouncedReprocess();
});

// Автоматическая повторная обработка
let reprocessTimeout;
function debouncedReprocess() {
    if (!pdfDocument) return;

    clearTimeout(reprocessTimeout);
    reprocessTimeout = setTimeout(async () => {
        console.log('Выполняется повторная обработка с новыми настройками...');
        await processPDFDocument(true);
    }, 500);
}

// Обработка PDF файла
async function handlePDFFile(file) {
    try {
        resetConverter();
        pdfFile = file;

        showProgress('Загрузка PDF файла...');

        const arrayBuffer = await file.arrayBuffer();
        pdfDocument = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

        await processPDFDocument(false);

    } catch (error) {
        showError('Ошибка при загрузке PDF: ' + error.message);
        console.error('PDF loading error:', error);
    }
}

// Процесс обработки документа (инфо, превью и тип)
async function processPDFDocument(isReprocess = false) {
    try {
        if (!isReprocess) {
            showProgress('Определение типа PDF...');
            pdfType = await determinePDFType(pdfDocument);
        }

        // Показываем информацию о PDF
        await showPDFInfo(pdfFile);

        // Генерируем превью
        await generateThumbnails(isReprocess);

        // Показываем настройки и превью
        settingsSection.style.display = 'block';
        previewSection.style.display = 'block';
        hideProgress();
    } catch (error) {
        showError('Ошибка при обработке PDF: ' + error.message);
        console.error('PDF processing error:', error);
    }
}

// Определение типа PDF
async function determinePDFType(pdf) {
    try {
        const page = await pdf.getPage(1);
        const ops = await page.getOperatorList();

        let hasVector = false;
        let hasRaster = false;
        let hasText = false;

        // Проверяем векторные операции
        const vectorOps = [
            pdfjsLib.OPS.fill, pdfjsLib.OPS.stroke,
            pdfjsLib.OPS.rectangle, pdfjsLib.OPS.moveTo,
            pdfjsLib.OPS.lineTo, pdfjsLib.OPS.curveTo,
            pdfjsLib.OPS.clip, pdfjsLib.OPS.clipEvenOdd
        ];

        for (let i = 0; i < ops.fnArray.length; i++) {
            const op = ops.fnArray[i];

            if (vectorOps.includes(op)) {
                hasVector = true;
            }

            if (op === pdfjsLib.OPS.showText || op === pdfjsLib.OPS.showSpacedText) {
                hasText = true;
            }

            if (op === pdfjsLib.OPS.paintImageXObject ||
                op === pdfjsLib.OPS.paintImageMaskXObject ||
                op === pdfjsLib.OPS.paintInlineImageXObject) {
                hasRaster = true;
            }
        }

        // Дополнительная проверка ресурсов
        const resources = await page.getResources();
        const xObjects = resources.get('XObject');

        if (xObjects) {
            const keys = xObjects.getKeys();
            for (const key of keys) {
                const xObject = xObjects.get(key);
                if (xObject && xObject.subtype === 'Image') {
                    hasRaster = true;
                    break;
                }
            }
        }

        // Определяем тип
        if (hasText && hasVector && !hasRaster) return 'vector';
        if (hasRaster && !hasVector && !hasText) return 'raster';
        if (hasText && !hasRaster) return 'text';
        return 'mixed';

    } catch (error) {
        console.error('PDF type determination error:', error);
        return 'unknown';
    }
}

// Показ информации о PDF
async function showPDFInfo(file) {
    document.getElementById('pdfName').textContent = file.name;

    let dimensionsText = '';
    try {
        const page = await pdfDocument.getPage(1);
        const viewport = page.getViewport({ scale: settings.scale });
        dimensionsText = ` | Разрешение: ${Math.round(viewport.width)}x${Math.round(viewport.height)}px`;
    } catch (e) {
        console.error('Error getting page dimensions:', e);
    }

    document.getElementById('pdfDetails').textContent =
        `Страниц: ${pdfDocument.numPages} | Размер: ${formatFileSize(file.size)}${dimensionsText}`;

    const typeTag = document.getElementById('pdfTypeTag');
    const typeLabels = {
        'vector': 'Векторный PDF',
        'raster': 'Растровый PDF',
        'text': 'Текстовый PDF',
        'mixed': 'Смешанный PDF',
        'unknown': 'Неизвестный тип'
    };

    const typeColors = {
        'vector': '#27ae60',
        'raster': '#e74c3c',
        'text': '#3498db',
        'mixed': '#f39c12',
        'unknown': '#95a5a6'
    };

    typeTag.textContent = typeLabels[pdfType] || 'Неизвестный тип';
    typeTag.style.background = typeColors[pdfType] || '#95a5a6';
}

// Генерация миниатюр
async function generateThumbnails(isReprocess = false) {
    const container = document.getElementById('thumbnailsContainer');

    // Если это повторная обработка, мы можем не пересоздавать всё, 
    // но для простоты реализации и чистоты кода обновим контент
    container.innerHTML = '';

    const totalPages = Math.min(pdfDocument.numPages, 20); // Ограничиваем для производительности

    for (let i = 1; i <= totalPages; i++) {
        const thumbnailDiv = document.createElement('div');
        thumbnailDiv.className = 'thumbnail';
        thumbnailDiv.dataset.page = i;

        // Сохраняем состояние чекбокса если это повторная обработка
        const isChecked = isReprocess ? selectedPages.has(i) : true;

        thumbnailDiv.innerHTML = `
            <div class="thumbnail-img">
                <canvas id="thumbCanvas${i}"></canvas>
            </div>
            <div class="thumbnail-info">
                <p>Страница ${i}</p>
                <label class="checkbox-label">
                    <input type="checkbox" class="page-checkbox" data-page="${i}" ${isChecked ? 'checked' : ''}>
                    Выбрать для конвертации
                </label>
            </div>
        `;

        container.appendChild(thumbnailDiv);

        // Отрисовываем миниатюру
        try {
            await renderPageThumbnail(i);
        } catch (error) {
            console.error(`Error rendering thumbnail for page ${i}:`, error);
        }

        // Если это новая загрузка, добавляем всё в выбранные
        if (!isReprocess) {
            selectedPages.add(i);
        }
    }

    // Обработчики для чекбоксов
    document.querySelectorAll('.page-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', function () {
            const pageNum = parseInt(this.dataset.page);
            if (this.checked) {
                selectedPages.add(pageNum);
            } else {
                selectedPages.delete(pageNum);
            }
        });
    });
}

// Отрисовка миниатюры страницы
async function renderPageThumbnail(pageNumber) {
    const page = await pdfDocument.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 0.2 }); // Маленький масштаб для миниатюр

    const canvas = document.getElementById(`thumbCanvas${pageNumber}`);
    const context = canvas.getContext('2d');

    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
        canvasContext: context,
        viewport: viewport
    };

    await page.render(renderContext).promise;

    // Преобразуем canvas в img для лучшего отображения
    const img = new Image();
    img.src = canvas.toDataURL('image/jpeg', settings.quality);
    img.style.width = '100%';
    img.style.height = '200px';
    img.style.objectFit = 'cover';

    canvas.replaceWith(img);
}

// Основная функция конвертации
async function convertPDFToJPG() {
    try {
        showProgress('Начинаем конвертацию...');

        const pagesToConvert = Array.from(selectedPages).sort((a, b) => a - b);
        const totalPages = pagesToConvert.length;
        const zip = new JSZip();

        let convertedCount = 0;

        for (const pageNum of pagesToConvert) {
            try {
                showProgress(`Конвертация страницы ${pageNum} из ${totalPages}...`);

                const jpgData = await convertPageToJPG(pageNum);
                const fileName = generateFileName(pageNum, totalPages);

                zip.file(fileName, jpgData, { binary: true });

                convertedCount++;
                updateProgress((convertedCount / totalPages) * 100,
                    `Обработано: ${convertedCount} из ${totalPages} страниц`);

            } catch (error) {
                console.error(`Error converting page ${pageNum}:`, error);
                // Продолжаем с другими страницами
            }
        }

        showProgress('Создание ZIP архива...');

        const zipBlob = await zip.generateAsync({ type: 'blob' },
            (metadata) => {
                updateProgress(metadata.percent,
                    `Создание архива: ${Math.round(metadata.percent)}%`);
            }
        );

        showProgress('Скачивание архива...');

        const downloadName = generateDownloadName();
        saveAs(zipBlob, downloadName);

        setTimeout(() => {
            hideProgress();
            showSuccess('Конвертация завершена успешно!');
        }, 1000);

    } catch (error) {
        showError('Ошибка при конвертации: ' + error.message);
        console.error('Conversion error:', error);
    }
}

// Конвертация одной страницы в JPG
async function convertPageToJPG(pageNumber) {
    const page = await pdfDocument.getPage(pageNumber);

    // Используем выбранный масштаб
    const viewport = page.getViewport({ scale: settings.scale });

    // Создаем canvas с высокой плотностью пикселей для качественных изображений
    const scaleMultiplier = window.devicePixelRatio || 1;
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width * scaleMultiplier;
    canvas.height = viewport.height * scaleMultiplier;

    const context = canvas.getContext('2d');

    // Масштабируем контекст для высокого качества
    context.scale(scaleMultiplier, scaleMultiplier);

    const renderContext = {
        canvasContext: context,
        viewport: viewport,
        enableWebGL: true,
        renderInteractiveForms: false
    };

    // Отрисовываем страницу
    await page.render(renderContext).promise;

    // Конвертируем в JPG с выбранным качеством
    return new Promise((resolve, reject) => {
        try {
            canvas.toBlob(
                (blob) => {
                    if (blob) {
                        resolve(blob);
                    } else {
                        reject(new Error('Не удалось создать изображение'));
                    }
                },
                'image/jpeg',
                settings.quality
            );
        } catch (error) {
            reject(error);
        }
    });
}

// Генерация имени файла
function generateFileName(pageNum, totalPages) {
    const paddedPage = pageNum.toString().padStart(totalPages.toString().length, '0');

    switch (settings.naming) {
        case 'original':
            return `${pdfFile.name.replace('.pdf', '')}_${paddedPage}.jpg`;
        case 'timestamp':
            const date = new Date();
            const dateStr = `${date.getDate().toString().padStart(2, '0')}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getFullYear()}`;
            return `${dateStr}_${paddedPage}.jpg`;
        default:
            return `Страница_${paddedPage}.jpg`;
    }
}

// Генерация имени для скачивания
function generateDownloadName() {
    const date = new Date();
    const dateStr = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;

    return `PDF_конвертированные_${dateStr}.zip`;
}

// Вспомогательные функции
function showProgress(message) {
    progressContainer.style.display = 'block';
    previewSection.style.display = 'none';
    settingsSection.style.display = 'none';
    document.getElementById('statusText').textContent = message;
}

function updateProgress(percent, details = '') {
    const progressBar = document.getElementById('progressBar');
    const progressDetails = document.getElementById('progressDetails');

    progressBar.style.width = `${percent}%`;
    if (details) {
        progressDetails.textContent = details;
    }
}

function hideProgress() {
    progressContainer.style.display = 'none';
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
    hideProgress();

    setTimeout(() => {
        errorMessage.style.display = 'none';
    }, 5000);
}

function showSuccess(message) {
    // Можно добавить уведомление об успехе
    alert(message);
}

function resetConverter() {
    pdfDocument = null;
    pdfFile = null;
    selectedPages.clear();

    previewSection.style.display = 'none';
    settingsSection.style.display = 'none';
    progressContainer.style.display = 'none';
    errorMessage.style.display = 'none';

    document.getElementById('thumbnailsContainer').innerHTML = '';
    pdfInput.value = '';
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Информация о поддерживаемых форматах
console.log('PDF to JPG Converter loaded');
console.log('Supports: Multi-page PDFs, Vector PDFs, Raster PDFs, ZIP archive output');
