class InvoiceManager {
  constructor() {
    this.invoices = this.loadInvoices();
    this.editingInvoiceId = null;
    this.setupPages();
  }

  setupPages() {
    if (document.getElementById('invoiceTableBody')) {
      this.renderInvoices();
      document.getElementById('createInvoiceBtn').onclick = () =>
        window.location.href = 'create-invoice.html';
      document.getElementById('searchInput').oninput = (e) =>
        this.renderInvoices(e.target.value);
      document.addEventListener('click', () =>
        document.querySelectorAll('.select-dropdown').forEach((d) => d.classList.remove('show'))
      );
    }

    if (document.getElementById('invoiceForm')) {
      this.setupInvoiceForm();
    }
  }

  // -- INVOICE LIST PAGE --
  renderInvoices(search = '') {
    const body = document.getElementById('invoiceTableBody');
    const noInvoices = document.getElementById('noInvoices');
    body.innerHTML = '';
    let filtered = this.invoices;
    if (search && search.trim() !== '') {
      filtered = filtered.filter(
        (inv) =>
          inv.id.toLowerCase().includes(search.toLowerCase()) ||
          inv.customerName.toLowerCase().includes(search.toLowerCase())
      );
    }
    filtered.forEach((inv, idx) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>
          <span class="status-btn ${inv.status === 'Paid' ? 'status-paid' : 'status-notpaid'
        }">${inv.status}</span>
        </td>
        <td>${inv.id}</td>
        <td>${inv.customerName}</td>
        <td>${parseFloat(inv.grandTotal || 0).toFixed(2)}</td>
        <td style="position:relative;">
          <button class="select-btn" onclick="invoiceManager.toggleDropdown(${idx}, event)">Select ▼</button>
          <div class="select-dropdown" id="dropdown-${idx}">
            <button onclick="invoiceManager.editInvoice('${inv.id}')">Edit</button>
            <button onclick="invoiceManager.deleteInvoice('${inv.id}')">Delete</button>
          </div>
        </td>
      `;
      body.appendChild(row);
    });
    noInvoices.style.display = filtered.length ? 'none' : 'block';
  }

  toggleDropdown(idx, event) {
    event.stopPropagation();
    document.querySelectorAll('.select-dropdown').forEach((d) => d.classList.remove('show'));
    document.getElementById('dropdown-' + idx).classList.toggle('show');
  }

  editInvoice(invoiceId) {
    localStorage.setItem('editingInvoice', invoiceId);
    window.location.href = 'create-invoice.html';
  }

  deleteInvoice(invoiceId) {
    if (!confirm('Delete this invoice?')) return;
    this.invoices = this.invoices.filter((inv) => inv.id !== invoiceId);
    this.saveInvoices();
    this.renderInvoices(document.getElementById('searchInput').value || '');
  }

  // -- CREATE/EDIT INVOICE PAGE --
  setupInvoiceForm() {
    // Initialize status dropdown functionality FIRST
    this.initializeStatusDropdown();

    const itemsContainer = document.getElementById('itemsContainer');
    const urlId = localStorage.getItem('editingInvoice');
    let editingInvoice = null;

    if (urlId) {
      editingInvoice = this.invoices.find((inv) => inv.id === urlId);
      localStorage.removeItem('editingInvoice');
      if (editingInvoice) {
        this.fillInvoiceForm(editingInvoice);
      }
      this.editingInvoiceId = urlId;
    } else {
      this.addItemRow();
      document.getElementById('invoiceId').value = this.generateInvoiceId();
      document.getElementById('invoiceDate').value = new Date().toISOString().slice(0, 10);
      // Set default status
      const statusSelect = document.getElementById('invoiceStatus');
      if (statusSelect) {
        statusSelect.value = 'Not Paid';
        this.updateStatusStyle();
      }
    }

    document.getElementById('addItemBtn').onclick = () => this.addItemRow();
    itemsContainer.addEventListener('input', (e) => {
      const classes = e.target.classList;
      if (classes.contains('item-quantity') || classes.contains('item-price') || classes.contains('item-tax')) {
        this.updateRowTotal(e.target.closest('.item-row'));
        this.updateTotals();
      }
    });
    itemsContainer.addEventListener('click', (e) => {
      if (e.target.classList.contains('remove-item')) {
        e.target.closest('.item-row').remove();
        this.updateTotals();
      }
    });
    document.getElementById('saveInvoiceBtn').onclick = () => this.handleSaveInvoice();
    document.getElementById('generatePdfBtn').onclick = () => this.handleGeneratePdf();
    this.updateTotals();
  }

  // NEW: Initialize status dropdown with proper event handling
  initializeStatusDropdown() {
    const statusSelect = document.getElementById('invoiceStatus');
    if (statusSelect) {
      // Remove any existing event listeners
      statusSelect.onchange = null;

      // Add the change event listener
      statusSelect.addEventListener('change', () => {
        console.log('Status changed to:', statusSelect.value); // Debug log
        this.updateStatusStyle();
      });

      // Initial style update
      this.updateStatusStyle();
    }
  }

  // UPDATED: Move updateStatusStyle to be a class method
  updateStatusStyle() {
    const statusSelect = document.getElementById('invoiceStatus');
    if (!statusSelect) return;

    // Remove existing classes
    statusSelect.classList.remove('status-paid', 'status-notpaid');

    // Add appropriate class based on value
    if (statusSelect.value === 'Paid') {
      statusSelect.classList.add('status-paid');
    } else {
      statusSelect.classList.add('status-notpaid');
    }

    console.log('Status style updated:', statusSelect.value, statusSelect.classList.toString()); // Debug log
  }

  fillInvoiceForm(inv) {
    document.getElementById('invoiceId').value = inv.id || '';
    document.getElementById('invoiceDate').value = inv.date || '';
    document.getElementById('businessName').value = inv.businessName || '';
    document.getElementById('businessEmail').value = inv.businessEmail || '';
    document.getElementById('businessAddress').value = inv.businessAddress || '';
    document.getElementById('customerName').value = inv.customerName || '';
    document.getElementById('customerEmail').value = inv.customerEmail || '';
    document.getElementById('customerAddress').value = inv.customerAddress || '';

    // Set status AFTER other fields
    const statusSelect = document.getElementById('invoiceStatus');
    if (statusSelect) {
      statusSelect.value = inv.status || 'Not Paid';
      // Use setTimeout to ensure the value is set before updating style
      setTimeout(() => {
        this.updateStatusStyle();
      }, 100);
    }

    const container = document.getElementById('itemsContainer');
    container.innerHTML = '';
    (inv.items || []).forEach((item) => this.addItemRow(item));
    if ((inv.items || []).length === 0) this.addItemRow();
  }

  addItemRow(data = {}) {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.innerHTML = `
    <input type="text" class="item-description" placeholder="Item Description" required value="${data.description || ''}" />
    <input type="number" class="item-quantity" min="1" placeholder="Quantity" value="${data.quantity || ''}" required />
    <input type="number" class="item-price" step="0.01" min="0" placeholder="Price" value="${data.price || ''}" required />
    <input type="number" class="item-tax" step="0.01" min="0" placeholder="Tax" value="${data.taxRate || ''}" />
    <span class="item-total">₹${data.total ? data.total.toFixed(2) : '0.00'}</span>
    <button type="button" class="remove-item">&times;</button>
  `;
    document.getElementById('itemsContainer').appendChild(row);
    this.updateRowTotal(row);
    this.updateTotals();
  }


  updateRowTotal(row) {
    const quantity = parseFloat(row.querySelector('.item-quantity').value) || 0;
    const price = parseFloat(row.querySelector('.item-price').value) || 0;
    const taxRate = parseFloat(row.querySelector('.item-tax').value) || 0;
    const subtotal = quantity * price;
    const tax = subtotal * (taxRate / 100);
    row.querySelector('.item-total').textContent = `₹${(subtotal + tax).toFixed(2)}`;
  }

  updateTotals() {
    let subtotal = 0,
      totalTax = 0;
    document.querySelectorAll('.item-row').forEach((row) => {
      const quantity = parseFloat(row.querySelector('.item-quantity').value) || 0;
      const price = parseFloat(row.querySelector('.item-price').value) || 0;
      const taxRate = parseFloat(row.querySelector('.item-tax').value) || 0;
      const rowSubtotal = quantity * price;
      const rowTax = rowSubtotal * (taxRate / 100);
      subtotal += rowSubtotal;
      totalTax += rowTax;
    });
    document.getElementById('subtotal').textContent = `₹${subtotal.toFixed(2)}`;
    document.getElementById('totalTax').textContent = `₹${totalTax.toFixed(2)}`;
    document.getElementById('grandTotal').textContent = `₹${(subtotal + totalTax).toFixed(2)}`;
  }

  handleSaveInvoice() {
    const inv = this.getInvoiceFromForm();
    if (!inv) return;
    let existed = false;
    if (this.editingInvoiceId) {
      const idx = this.invoices.findIndex((i) => i.id === this.editingInvoiceId);
      if (idx !== -1) {
        this.invoices[idx] = inv;
        existed = true;
      }
    }
    if (!existed) {
      if (this.invoices.some((i) => i.id === inv.id)) {
        alert('Invoice ID already exists!');
        return;
      }
      this.invoices.push(inv);
    }
    this.saveInvoices();
    window.location.href = 'index.html';
  }

  getInvoiceFromForm() {
    const form = document.getElementById('invoiceForm');
    if (!form.checkValidity()) {
      form.reportValidity();
      return null;
    }
    const items = [];
    document.querySelectorAll('.item-row').forEach((row) => {
      const description = row.querySelector('.item-description').value;
      const quantity = parseFloat(row.querySelector('.item-quantity').value);
      const price = parseFloat(row.querySelector('.item-price').value);
      const taxRate = parseFloat(row.querySelector('.item-tax').value) || 0;
      const subtotal = quantity * price;
      const tax = subtotal * (taxRate / 100);
      const total = subtotal + tax;
      if (description && quantity && price) items.push({ description, quantity, price, taxRate, subtotal, tax, total });
    });
    if (items.length === 0) {
      alert('Add at least one item.');
      return null;
    }
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const totalTax = items.reduce((sum, item) => sum + item.tax, 0);
    const grandTotal = subtotal + totalTax;
    return {
      id: document.getElementById('invoiceId').value,
      date: document.getElementById('invoiceDate').value,
      status: document.getElementById('invoiceStatus').value,
      businessName: document.getElementById('businessName').value,
      businessEmail: document.getElementById('businessEmail').value,
      businessAddress: document.getElementById('businessAddress').value,
      customerName: document.getElementById('customerName').value,
      customerEmail: document.getElementById('customerEmail').value,
      customerAddress: document.getElementById('customerAddress').value,
      items,
      subtotal,
      totalTax,
      grandTotal,
      createdAt: new Date().toISOString(),
    };
  }

  handleGeneratePdf() {
    const inv = this.getInvoiceFromForm();
    if (!inv) return;
    generateInvoicePDF(inv);
  }

  // -- UTILS --
  generateInvoiceId() {
    const prefix = 'INV';
    const ts = Date.now().toString().slice(-6);
    return `${prefix}-${ts}`;
  }

  loadInvoices() {
    let list = localStorage.getItem('invoices');
    try {
      return list ? JSON.parse(list) : [];
    } catch {
      return [];
    }
  }

  saveInvoices() {
    localStorage.setItem('invoices', JSON.stringify(this.invoices));
  }
}

// Initialize the app
window.invoiceManager = new InvoiceManager();

