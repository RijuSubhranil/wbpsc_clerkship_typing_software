const PDFDocument = require('pdfkit');

const streamHardcopyPdf = (res, test) => {
    const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 50, bottom: 50, left: 55, right: 55 },
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
        'Content-Disposition',
        `attachment; filename="WBPSC_Typing_${test._id}.pdf"`
    );

    doc.pipe(res);

    doc
        .font('Helvetica-Bold')
        .fontSize(15)
        .text('WBPSC CLERKSHIP COMPUTER TYPING PRACTICE', { align: 'center' });

    doc
        .moveDown(0.3)
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#444444')
        .text(
            `Title: ${test.title}   |   Topic: ${test.topic}   |   Words: ${test.settings.wordCount}   |   Difficulty: ${test.settings.difficulty.toUpperCase()}`,
            { align: 'center' }
        );

    doc
        .moveDown(0.6)
        .strokeColor('#CCCCCC')
        .lineWidth(1)
        .moveTo(55, doc.y)
        .lineTo(540, doc.y)
        .stroke();

    doc.moveDown(1.2);

    doc
        .font('Times-Roman')
        .fontSize(13)
        .fillColor('#000000')
        .text(test.passage, {
            align: 'justify',
            lineGap: 7,
        });

    doc
        .moveDown(2)
        .font('Helvetica-Oblique')
        .fontSize(9)
        .fillColor('#666666')
        .text(
            'Instructions: Type the exact passage above. Minimum 200 words required. Qualifying marks: 140.',
            { align: 'center' }
        );

    doc.end();
};

module.exports = { streamHardcopyPdf };