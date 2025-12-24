import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Generates a PDF certificate for a student
 * @param {Object} data Certificate data
 * @param {string} data.studentName Name of the student
 * @param {string} data.cin CIN of the student
 * @param {string} data.trainingTitle Title of the training
 * @param {string} data.startDate Start date of the training
 * @param {string} data.endDate End date of the training
 * @param {string} data.issueDate Date of issue
 * @param {string} data.certificateId Unique certificate ID
 * @returns {Promise<string>} Path to the generated PDF
 */
export const generateCertificatePDF = async (data) => {
  const {
    studentName,
    cin,
    trainingTitle,
    startDate,
    endDate,
    issueDate,
    certificateId
  } = data;

  return new Promise((resolve, reject) => {
    try {
      // Create a new PDF document (A4 Landscape)
      const doc = new PDFDocument({
        layout: 'landscape',
        size: 'A4',
        margin: 0
      });

      const fileName = `certificate-${certificateId}.pdf`;
      const uploadsDir = path.join(process.cwd(), 'uploads', 'certificates');
      
      // Ensure directory exists
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      
      const filePath = path.join(uploadsDir, fileName);
      const stream = fs.createWriteStream(filePath);

      doc.pipe(stream);

      // --- Draw Certificate Content ---
      
      // 1. Background / Border
      const width = doc.page.width;
      const height = doc.page.height;
      const margin = 40;

      // Outer border
      doc.rect(margin, margin, width - margin * 2, height - margin * 2)
         .lineWidth(3)
         .stroke('#4F46E5'); // Purple/Indigo color from the UI

      // Inner border
      doc.rect(margin + 10, margin + 10, width - (margin + 10) * 2, height - (margin + 10) * 2)
         .lineWidth(1)
         .stroke('#E5E7EB');

      // 2. Header
      doc.y = 80;
      doc.fillColor('#1F2937')
         .fontSize(40)
         .text('CERTIFICAT DE RÉUSSITE', { align: 'center' });

      doc.moveDown();
      doc.fontSize(16)
         .fillColor('#4B5563')
         .text('Ce certificat est fièrement décerné à', { align: 'center' });

      // 3. Student Name
      doc.moveDown();
      doc.fontSize(48)
         .fillColor('#111827')
         .text(studentName, { align: 'center' });
      
      // 4. CIN Info
      doc.fontSize(14)
         .fillColor('#6B7280')
         .text(`Titulaire du CIN n°: ${cin || 'N/A'}`, { align: 'center' });

      doc.moveDown(2);
      doc.fontSize(16)
         .fillColor('#4B5563')
         .text('Pour avoir complété avec succès la formation intitulée :', { align: 'center' });

      // 5. Training Title
      doc.moveDown();
      doc.fontSize(24)
         .fillColor('#4F46E5')
         .text(`"${trainingTitle}"`, { align: 'center' });

      // 6. Dates
      doc.moveDown();
      doc.fontSize(14)
         .fillColor('#4B5563')
         .text(`Session du ${startDate} au ${endDate}`, { align: 'center' });

      // 7. Footer Info
      const footerY = height - 120;
      
      // Left side: Issue Date
      doc.fontSize(12)
         .fillColor('#6B7280')
         .text(`Délivré le : ${issueDate}`, 100, footerY);
      
      // Right side: Certificate ID
      doc.text(`ID Certificat : ${certificateId}`, width - 300, footerY, { align: 'right', width: 200 });

      // 8. Signatures (Placeholders)
      doc.moveTo(100, footerY - 10).lineTo(250, footerY - 10).stroke('#D1D5DB');
      doc.moveTo(width - 250, footerY - 10).lineTo(width - 100, footerY - 10).stroke('#D1D5DB');
      
      doc.fontSize(10)
         .text('Date d\'émission', 100, footerY + 15, { width: 150, align: 'center' });
      doc.text('Signature de l\'organisme', width - 250, footerY + 15, { width: 150, align: 'center' });

      // 9. Platform Branding
      doc.fontSize(18)
         .fillColor('#4F46E5')
         .text('AL-IDHAFA', width / 2 - 50, height - 70, { width: 100, align: 'center' });

      doc.end();

      stream.on('finish', () => {
        // Return relative path for storage
        resolve(path.join('uploads', 'certificates', fileName));
      });

      stream.on('error', (err) => {
        reject(err);
      });

    } catch (error) {
      reject(error);
    }
  });
};
