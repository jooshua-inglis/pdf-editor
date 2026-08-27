import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import type { PDFPageProxy } from 'pdfjs-dist'
import { PDFDocument, PDFPage } from 'pdf-lib'
import * as uuid from 'uuid'
import type { PageData } from './types'

// Setting worker path to worker bundle.
GlobalWorkerOptions.workerSrc = 'https://npmcdn.com/pdfjs-dist@3.0.279/build/pdf.worker.js'

export function filesFromDropEvent(event: DragEvent) {
    const files: File[] = []
    const items = event.dataTransfer?.items
    if (!items) {
        return files
    }
    for (let i = 0; i < items.length; i++) {
        if (items[i].kind === 'file') {
            const file = items[i].getAsFile()
            file && files.push(file)
        }
    }
    return files
}

function isImageFile(file: File) {
    return file.type === 'image/png' || file.type === 'image/jpeg'
}

function isPdfFile(file: File) {
    return file.type === 'application/pdf'
}

// Treat image pixels as 96dpi and convert to pdf points (72dpi) so the
// generated page matches the image's aspect ratio with no borders.
const POINTS_PER_PIXEL = 0.75

async function imageToPdfBytes(file: File): Promise<Uint8Array> {
    const imageBytes = await getByteArray(file)
    const pdfDoc = await PDFDocument.create()
    const image = file.type === 'image/png' ? await pdfDoc.embedPng(imageBytes) : await pdfDoc.embedJpg(imageBytes)

    const width = image.width * POINTS_PER_PIXEL
    const height = image.height * POINTS_PER_PIXEL

    const page = pdfDoc.addPage([width, height])
    page.drawImage(image, { x: 0, y: 0, width, height })

    return pdfDoc.save()
}

async function extractPdfRenderers(data: Uint8Array) {
    const pdf = await getDocument(data).promise

    const pages: PDFPageProxy[] = []
    for (let pageIndex = 0; pageIndex < pdf.numPages; pageIndex++) {
        pages.push(await pdf.getPage(pageIndex + 1))
    }
    return pages
}

async function getByteArray(file: File): Promise<Uint8Array> {
    const fileReader = new FileReader()
    return new Promise(function (resolve, reject) {
        fileReader.onload = function (ev) {
            if (ev.target?.result == null) {
                return
            }
            if (typeof ev.target.result === 'string') {
                return
            }
            resolve(new Uint8Array(ev.target.result))
        }
        fileReader.onerror = () => {
            reject('error loading file')
        }

        fileReader.readAsArrayBuffer(file)
    })
}

export function saveData(typedArray: Uint8Array, fileName: string) {
    // pdf-lib always backs this with a plain ArrayBuffer, never a SharedArrayBuffer.
    const uri = URL.createObjectURL(new Blob([typedArray.buffer as ArrayBuffer], { type: 'application/pdf' }))
    const downloadLink = document.createElement('a')
    downloadLink.href = uri
    downloadLink.download = fileName

    document.body.appendChild(downloadLink)
    downloadLink.click()
    document.body.removeChild(downloadLink)
}

export function openFilePicker(): Promise<File[]> {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/pdf,image/png,image/jpeg'
    input.multiple = true
    input.click()
    return new Promise<File[]>((resolve, reject) => {
        input.onchange = () => {
            const curFiles = input.files
            resolve(curFiles ? [...curFiles] : [])
        }
        input.onerror = (event) => {
            if (typeof event === 'string') {
                return reject(new Error(event))
            }
            return reject(new Error('Could not get file'))
        }
    })
}

export async function addFiles(files: File[]): Promise<PageData[]> {
    const newPages: PageData[] = []
    await Promise.all(
        files.map(async (file) => {
            let pdfData: Uint8Array
            if (isImageFile(file)) {
                pdfData = await imageToPdfBytes(file)
            } else if (isPdfFile(file)) {
                pdfData = await getByteArray(file)
            } else {
                console.error(`Unsupported file type: ${file.type || file.name}`)
                return
            }

            const pageRenderers = await extractPdfRenderers(pdfData)

            const pdfDoc = await PDFDocument.load(pdfData)
            const pages = pdfDoc.getPages()

            for (let i = 0; i < pages.length; i++) {
                newPages.push({
                    id: uuid.v4(),
                    number: i + 1,
                    docTitle: file.name,
                    pageRenderer: pageRenderers[i],
                    page: pages[i],
                })
            }
        })
    )
    return newPages
}

export async function exportPages(pages: PageData[]) {
    const documentToExport = await PDFDocument.create()

    const docMap = new Map<string, PDFDocument>()
    const pagesMap = new Map<string, PDFPage[]>()
    for (const p of pages) {
        docMap.set(p.docTitle, p.page.doc)
    }

    for (const [t, d] of Array.from(docMap)) {
        const copiedPages = await documentToExport.copyPages(d, d.getPageIndices())
        pagesMap.set(t, copiedPages)
    }

    pages.forEach((page) => {
        const copiedPage = pagesMap.get(page.docTitle)?.[page.number - 1]
        if (!copiedPage) {
            console.error('could not find page')
            return
        }
        documentToExport.addPage(copiedPage)
    })
    const pdfBytes = await documentToExport.save()

    saveData(pdfBytes, 'edited.pdf')
}
