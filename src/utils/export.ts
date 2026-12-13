import html2canvas from 'html2canvas';
import UPNG from 'upng-js';
import { ExportService, ExportOptions } from '@/types';

const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  format: 'png',
  quality: 1.0,
  scale: 3,
};

const createFilename = (title?: string, format: string = 'png'): string => {
  const sanitizedTitle = title
    ? title
        .trim()
        .replace(/[^a-zA-Z0-9\-_\s]/g, '')
        .replace(/\s+/g, '-')
    : '';
  const dateStr = new Date().toISOString().split('T')[0];

  return sanitizedTitle
    ? `fretboard-${sanitizedTitle}-${dateStr}.${format}`
    : `fretboard-${dateStr}.${format}`;
};

const encodePalettePng = (canvas: HTMLCanvasElement, colors: number): Blob => {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is not available');

  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const png = UPNG.encode([data.buffer as ArrayBuffer], canvas.width, canvas.height, colors);
  return new Blob([png], { type: 'image/png' });
};

const canvasToBlob = (
  canvas: HTMLCanvasElement,
  { format, quality }: Pick<ExportOptions, 'format' | 'quality'>
): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const isJpg = format === 'jpg';
    canvas.toBlob(
      result => (result ? resolve(result) : reject(new Error('Failed to create image blob'))),
      isJpg ? 'image/jpeg' : 'image/png',
      isJpg ? quality : undefined
    );
  });

export const exportService: ExportService = {
  exportToImage: async (
    fretboardRef: React.RefObject<HTMLDivElement>,
    options: Partial<ExportOptions> = {},
    title?: string
  ): Promise<void> => {
    const finalOptions = { ...DEFAULT_EXPORT_OPTIONS, ...options };

    if (!fretboardRef.current) {
      throw new Error('Fretboard reference is not available');
    }

    try {
      const exportWrapper = document.createElement('div');
      exportWrapper.style.cssText = `
        background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
        padding: 40px;
        border-radius: 20px;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
        font-family: 'Poppins', system-ui, -apple-system, sans-serif;
        position: relative;
      `;

      const mainTitle = document.createElement('div');
      mainTitle.style.cssText = `
        text-align: center;
        margin-bottom: 30px;
        font-size: 32px;
        font-weight: 700;
        color: #1e293b;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        font-family: 'Montserrat', sans-serif;
        letter-spacing: 0.02em;
      `;

      if (title && title.trim()) {
        mainTitle.textContent = title.trim();
      } else {
        mainTitle.innerHTML = '🎸 Frettar - Guitar Fretboard';
      }

      exportWrapper.appendChild(mainTitle);

      const fretboardClone = fretboardRef.current.cloneNode(true) as HTMLElement;
      fretboardClone.style.cssText = `
        border: 4px solid #1e293b;
        border-radius: 16px;
        background: linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%);
        box-shadow:
          0 20px 25px -5px rgba(0, 0, 0, 0.1),
          0 10px 10px -5px rgba(0, 0, 0, 0.04),
          inset 0 1px 0 rgba(255, 255, 255, 0.1);
        overflow: visible;
      `;

      const originalFretCells = fretboardRef.current.querySelectorAll('[data-string]');
      const cellStyles = new Map();

      originalFretCells.forEach((cell: Element) => {
        const htmlCell = cell as HTMLElement;
        const computedStyle = window.getComputedStyle(htmlCell);
        const key = `${htmlCell.dataset.string}-${htmlCell.dataset.fret}`;
        cellStyles.set(key, {
          borderRadius: computedStyle.borderRadius,
          width: computedStyle.width,
          height: computedStyle.height,
          isSelected:
            htmlCell.style.backgroundColor &&
            htmlCell.style.backgroundColor !== 'white' &&
            htmlCell.style.backgroundColor !== '' &&
            htmlCell.style.backgroundColor !== 'rgb(255, 255, 255)' &&
            htmlCell.style.backgroundColor !== '#e9ecef' &&
            htmlCell.style.backgroundColor !== 'rgb(233, 236, 239)',
        });
      });

      const fretCells = fretboardClone.querySelectorAll('[data-string]');
      fretCells.forEach((cell: Element) => {
        const htmlCell = cell as HTMLElement;
        const key = `${htmlCell.dataset.string}-${htmlCell.dataset.fret}`;
        const originalStyle = cellStyles.get(key);

        if (originalStyle?.isSelected) {
          htmlCell.style.borderRadius = '9999px';
          htmlCell.style.boxShadow = `
            0 0 0 2px ${htmlCell.style.backgroundColor}30,
            0 4px 8px rgba(0, 0, 0, 0.1),
            0 0 0 6px #3b82f6
          `;
          htmlCell.style.border = '3px solid #111827';
          htmlCell.style.transform = 'scale(0.95)';
        } else {
          htmlCell.style.boxShadow = 'inset 0 1px 2px rgba(0, 0, 0, 0.05)';
          htmlCell.style.border = '1px solid #cbd5e1';
        }

        htmlCell.style.fontWeight = 'bold';
        htmlCell.style.fontSize = '10px';
        htmlCell.style.overflow = 'visible';
        htmlCell.style.position = 'relative';
        htmlCell.style.display = 'flex';
        htmlCell.style.alignItems = 'center';
        htmlCell.style.justifyContent = 'center';
        htmlCell.style.fontFamily = "'Space Mono', monospace";

        const annotation = htmlCell.querySelector('.absolute');
        if (annotation) {
          const htmlAnnotation = annotation as HTMLElement;
          htmlAnnotation.style.fontSize = '9px';
          htmlAnnotation.style.lineHeight = '1.2';
          htmlAnnotation.style.padding = '0px 5px 10px 5px';
          htmlAnnotation.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
          htmlAnnotation.style.borderRadius = '3px';
          htmlAnnotation.style.border = '1px solid rgba(0, 0, 0, 0.1)';
          htmlAnnotation.style.zIndex = '10';
          htmlAnnotation.style.minHeight = '16px';
          htmlAnnotation.style.display = 'flex';
          htmlAnnotation.style.alignItems = 'center';
          htmlAnnotation.style.justifyContent = 'center';
          htmlAnnotation.style.textAlign = 'center';
          htmlAnnotation.style.maxWidth = 'none';
          htmlAnnotation.style.overflow = 'visible';
          htmlAnnotation.style.whiteSpace = 'nowrap';
          htmlAnnotation.style.fontWeight = 'bold';
          htmlAnnotation.style.fontFamily = "'Space Mono', monospace";
        }
      });

      const stringLabels = fretboardClone.querySelectorAll('.w-15.h-15');
      stringLabels.forEach((label: Element) => {
        const htmlLabel = label as HTMLElement;
        htmlLabel.style.cssText += `
          background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
          box-shadow:
            0 4px 6px -1px rgba(0, 0, 0, 0.1),
            inset 0 1px 0 rgba(255, 255, 255, 0.1);
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
          font-family: 'Space Mono', monospace;
        `;
      });

      const fretNumberCells = fretboardClone.querySelectorAll('.w-11');
      fretNumberCells.forEach((cell: Element) => {
        const htmlCell = cell as HTMLElement;
        if (htmlCell.classList.contains('h-10') || htmlCell.classList.contains('h-8')) {
          htmlCell.style.cssText += `
            background: linear-gradient(135deg, #475569 0%, #334155 100%);
            box-shadow:
              0 2px 4px rgba(0, 0, 0, 0.1),
              inset 0 1px 0 rgba(255, 255, 255, 0.1);
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Space Mono', monospace;
          `;
        }
      });

      const fretsLabel = fretboardClone.querySelector('.w-15');
      if (fretsLabel) {
        const htmlFretsLabel = fretsLabel as HTMLElement;
        htmlFretsLabel.style.cssText += `
          background: linear-gradient(135deg, #475569 0%, #334155 100%);
          box-shadow:
            0 2px 4px rgba(0, 0, 0, 0.1),
            inset 0 1px 0 rgba(255, 255, 255, 0.1);
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Space Mono', monospace;
        `;
      }

      exportWrapper.appendChild(fretboardClone);

      const footer = document.createElement('div');
      footer.style.cssText = `
        text-align: center;
        margin-top: 20px;
        font-size: 14px;
        color: #64748b;
        font-style: italic;
        font-family: 'Poppins', system-ui, -apple-system, sans-serif;
      `;
      footer.innerHTML = `frettar.pages.dev`;
      exportWrapper.appendChild(footer);

      exportWrapper.style.position = 'absolute';
      exportWrapper.style.left = '-9999px';
      exportWrapper.style.top = '-9999px';
      document.body.appendChild(exportWrapper);

      const canvas = await html2canvas(exportWrapper, {
        scale: finalOptions.scale,
        backgroundColor: '#f8fafc',
        useCORS: true,
        allowTaint: true,
        logging: false,
        width: exportWrapper.scrollWidth,
        height: exportWrapper.scrollHeight,
      });

      document.body.removeChild(exportWrapper);

      const blob = finalOptions.colors
        ? encodePalettePng(canvas, finalOptions.colors)
        : await canvasToBlob(canvas, finalOptions);

      const link = document.createElement('a');
      link.download = createFilename(title, finalOptions.format);
      const objectUrl = URL.createObjectURL(blob);
      link.href = objectUrl;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      console.error('Export failed:', error);
      throw new Error('Failed to export fretboard image');
    }
  },
};

export const exportToCanvas = async (
  fretboardRef: React.RefObject<HTMLDivElement>,
  options: Partial<ExportOptions> = {},
  title?: string
): Promise<HTMLCanvasElement> => {
  const finalOptions = { ...DEFAULT_EXPORT_OPTIONS, ...options };

  if (!fretboardRef.current) {
    throw new Error('Fretboard reference is not available');
  }

  try {
    const exportWrapper = document.createElement('div');
    exportWrapper.style.cssText = `
      background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
      padding: 40px;
      border-radius: 20px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
      font-family: 'Poppins', system-ui, -apple-system, sans-serif;
    `;

    if (title && title.trim()) {
      const titleElement = document.createElement('div');
      titleElement.style.cssText = `
        text-align: center;
        margin-bottom: 30px;
        font-size: 24px;
        font-weight: 700;
        color: #1e293b;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
        font-family: 'Montserrat', sans-serif;
        letter-spacing: 0.02em;
      `;
      titleElement.textContent = title.trim();
      exportWrapper.appendChild(titleElement);
    }

    const fretboardClone = fretboardRef.current.cloneNode(true) as HTMLElement;
    fretboardClone.style.cssText = `
      border: 4px solid #1e293b;
      border-radius: 16px;
      background: linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%);
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
      overflow: visible;
    `;

    const originalFretCells = fretboardRef.current.querySelectorAll('[data-string]');
    const cellStyles = new Map();

    originalFretCells.forEach((cell: Element) => {
      const htmlCell = cell as HTMLElement;
      const computedStyle = window.getComputedStyle(htmlCell);
      const key = `${htmlCell.dataset.string}-${htmlCell.dataset.fret}`;
      cellStyles.set(key, {
        borderRadius: computedStyle.borderRadius,
        isSelected:
          htmlCell.style.backgroundColor &&
          htmlCell.style.backgroundColor !== 'white' &&
          htmlCell.style.backgroundColor !== '' &&
          htmlCell.style.backgroundColor !== 'rgb(255, 255, 255)' &&
          htmlCell.style.backgroundColor !== '#e9ecef' &&
          htmlCell.style.backgroundColor !== 'rgb(233, 236, 239)',
      });
    });

    const fretCells = fretboardClone.querySelectorAll('[data-string]');
    fretCells.forEach((cell: Element) => {
      const htmlCell = cell as HTMLElement;
      const key = `${htmlCell.dataset.string}-${htmlCell.dataset.fret}`;
      const originalStyle = cellStyles.get(key);

      if (originalStyle?.isSelected) {
        htmlCell.style.borderRadius = '9999px';
        htmlCell.style.boxShadow = `
          0 0 0 2px ${htmlCell.style.backgroundColor}30,
          0 4px 8px rgba(0, 0, 0, 0.1),
          0 0 0 6px #3b82f6
        `;
        htmlCell.style.border = '3px solid #111827';
        htmlCell.style.transform = 'scale(0.95)';
      }
    });

    exportWrapper.appendChild(fretboardClone);

    exportWrapper.style.position = 'absolute';
    exportWrapper.style.left = '-9999px';
    exportWrapper.style.top = '-9999px';
    document.body.appendChild(exportWrapper);

    const canvas = await html2canvas(exportWrapper, {
      scale: finalOptions.scale,
      backgroundColor: '#f8fafc',
      useCORS: true,
      allowTaint: true,
      logging: false,
      width: exportWrapper.scrollWidth,
      height: exportWrapper.scrollHeight,
    });

    document.body.removeChild(exportWrapper);
    return canvas;
  } catch (error) {
    console.error('Canvas export failed:', error);
    throw new Error('Failed to export fretboard to canvas');
  }
};

export const exportToBlob = async (
  fretboardRef: React.RefObject<HTMLDivElement>,
  options: Partial<ExportOptions> = {},
  title?: string
): Promise<Blob> => {
  const finalOptions = { ...DEFAULT_EXPORT_OPTIONS, ...options };
  const canvas = await exportToCanvas(fretboardRef, finalOptions, title);

  return new Promise((resolve, reject) => {
    if (finalOptions.format === 'jpg') {
      canvas.toBlob(
        blob => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to create blob'));
          }
        },
        'image/jpeg',
        finalOptions.quality
      );
    } else {
      canvas.toBlob(blob => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to create blob'));
        }
      }, 'image/png');
    }
  });
};

export const getImageDataUrl = async (
  fretboardRef: React.RefObject<HTMLDivElement>,
  options: Partial<ExportOptions> = {},
  title?: string
): Promise<string> => {
  const finalOptions = { ...DEFAULT_EXPORT_OPTIONS, ...options };
  const canvas = await exportToCanvas(fretboardRef, finalOptions, title);

  if (finalOptions.format === 'jpg') {
    return canvas.toDataURL('image/jpeg', finalOptions.quality);
  } else {
    return canvas.toDataURL('image/png');
  }
};

export const printFretboard = async (
  fretboardRef: React.RefObject<HTMLDivElement>,
  options: Partial<ExportOptions> = {},
  title?: string
): Promise<void> => {
  try {
    const dataUrl = await getImageDataUrl(fretboardRef, options, title);

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      throw new Error('Failed to open print window');
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>Fretboard - Print</title>
          <style>
            body {
              margin: 0;
              padding: 20px;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
            }
            img {
              max-width: 100%;
              max-height: 100%;
              object-fit: contain;
            }
            @media print {
              body {
                padding: 0;
              }
            }
          </style>
        </head>
        <body>
          <img src="${dataUrl}" alt="Fretboard" />
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    const img = printWindow.document.querySelector('img') as HTMLImageElement;
    img.onload = () => {
      printWindow.print();
      printWindow.close();
    };
  } catch (error) {
    console.error('Print failed:', error);
    throw new Error('Failed to print fretboard');
  }
};
