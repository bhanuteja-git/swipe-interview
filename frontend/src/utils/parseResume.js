import pdfjsLib from 'pdfjs-dist/legacy/build/pdf.js'
import mammoth from 'mammoth'

export default async function parseResume(file) {
  const name = file.name || ''
  const isPdf = file.type === 'application/pdf' || name.toLowerCase().endsWith('.pdf')
  const isDocx = file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || name.toLowerCase().endsWith('.docx')

  if (isPdf) {
    const arrayBuffer = await file.arrayBuffer()
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
    const pdf = await loadingTask.promise
    let text = ''
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const tc = await page.getTextContent()
      text += ' ' + tc.items.map(item => item.str).join(' ')
    }
    return text
  } else if (isDocx) {
    const arrayBuffer = await file.arrayBuffer()
    const result = await mammoth.extractRawText({ arrayBuffer })
    return result.value
  } else {
    return await file.text()
  }
}
