// PDF Generation using jsPDF
function generateInvoicePDF(invoiceData) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Set font
    doc.setFont("helvetica");
    
    // Colors
    const primaryColor = [52, 152, 219]; // Blue
    const darkColor = [44, 62, 80]; // Dark Blue
    
    // Header
    doc.setFillColor(...primaryColor);
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont("helvetica", "bold");
    doc.text('INVOICE', 20, 25);
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(`Invoice #: ${invoiceData.id}`, 140, 20);
    doc.text(`Date: ${new Date(invoiceData.date).toLocaleDateString()}`, 140, 30);
    
    // Reset text color
    doc.setTextColor(...darkColor);
    
    // Business Details
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text('From:', 20, 60);
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(invoiceData.businessName, 20, 70);
    doc.text(invoiceData.businessEmail, 20, 78);
    
    // Split address into lines
    const businessAddressLines = doc.splitTextToSize(invoiceData.businessAddress, 80);
    doc.text(businessAddressLines, 20, 86);
    
    // Customer Details
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text('To:', 120, 60);
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(invoiceData.customerName, 120, 70);
    doc.text(invoiceData.customerEmail, 120, 78);
    
    const customerAddressLines = doc.splitTextToSize(invoiceData.customerAddress, 80);
    doc.text(customerAddressLines, 120, 86);
    
    // Items Table
    let yPosition = 120;
    
    // Table Header
    doc.setFillColor(240, 240, 240);
    doc.rect(20, yPosition - 5, 170, 10, 'F');
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text('Description', 25, yPosition);
    doc.text('Qty', 120, yPosition);
    doc.text('Price', 140, yPosition);
    doc.text('Tax%', 160, yPosition);
    doc.text('Total', 175, yPosition);
    
    yPosition += 15;
    
    // Table Items
    doc.setFont("helvetica", "normal");
    invoiceData.items.forEach((item, index) => {
        if (yPosition > 270) {
            doc.addPage();
            yPosition = 30;
        }
        
        // Alternate row background
        if (index % 2 === 1) {
            doc.setFillColor(248, 248, 248);
            doc.rect(20, yPosition - 5, 170, 10, 'F');
        }
        
        doc.text(item.description.substring(0, 40), 25, yPosition);
        doc.text(item.quantity.toString(), 125, yPosition);
        // Changed: Use "Rs." instead of ₹
        doc.text(`Rs.${item.price.toFixed(2)}`, 140, yPosition);
        doc.text(`${item.taxRate}%`, 162, yPosition);
        doc.text(`Rs.${item.total.toFixed(2)}`, 175, yPosition);
        
        yPosition += 12;
    });
    
    // Totals
    yPosition += 10;
    
    // Subtotal
    doc.setFont("helvetica", "normal");
    doc.text('Subtotal:', 140, yPosition);
    doc.text(`Rs.${invoiceData.subtotal.toFixed(2)}`, 175, yPosition);
    yPosition += 10;
    
    // Tax
    doc.text('Tax:', 140, yPosition);
    doc.text(`Rs.${invoiceData.totalTax.toFixed(2)}`, 175, yPosition);
    yPosition += 10;
    
    // Total
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text('Total:', 140, yPosition);
    doc.text(`Rs.${invoiceData.grandTotal.toFixed(2)}`, 175, yPosition);
    
    // Footer
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(128, 128, 128);
    doc.text('Thank you for your business!', 105, 280, { align: 'center' });
    
    // Save the PDF
    doc.save(`Invoice-${invoiceData.id}.pdf`);
}
