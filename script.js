import {
  db,
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy
} from "./firebase.js";

let customers = [];

const customersCollection = collection(db, "customers");
const $ = (id) => document.getElementById(id);

function normalizeCustomer(customer) {
  return {
    name: customer.name || "",
    phone: customer.phone || "",
    address: customer.address || "",
    openingBalance: Number(customer.openingBalance || 0),
    notes: customer.notes || "",
    payments: Array.isArray(customer.payments) ? customer.payments : []
  };
}

async function loadCustomers() {
  try {
    customers = [];

    const q = query(customersCollection, orderBy("createdAt", "asc"));
    const snapshot = await getDocs(q);

    snapshot.forEach((docSnap) => {
      customers.push({
        firebaseId: docSnap.id,
        ...normalizeCustomer(docSnap.data())
      });
    });

    renderCustomers();
  } catch (error) {
    console.error("Load customers error:", error);
    alert("Customers could not be loaded. Please check Firebase rules and console error.");
  }
}

function showToast(message, type = "success") {
  const toast = $("toast");

  toast.innerText = message;
  toast.className = type === "error" ? "toast show error" : "toast show";

  setTimeout(() => {
    toast.className = "toast";
  }, 2500);
}
async function saveCustomer() {
  const editId = $("editId").value;

  const existingCustomer = customers.find((customer) => customer.firebaseId === editId);

  const customer = {
    name: $("name").value.trim(),
    phone: $("phone").value.trim(),
    address: $("address").value.trim(),
    openingBalance: Number($("openingBalance").value),
    notes: $("notes").value.trim(),
    payments: existingCustomer ? existingCustomer.payments : []
  };

  if (!customer.name || customer.openingBalance <= 0) {
    alert("Please enter customer name and opening balance");
    return;
  }

  try {
    if (editId) {
      await updateDoc(doc(db, "customers", editId), customer);
    } else {
      await addDoc(customersCollection, {
        ...customer,
        createdAt: serverTimestamp()
      });
    }

    await loadCustomers();

    showToast(editId ? "Customer updated successfully!" : "Customer saved successfully!");

    clearForm();
  } catch (error) {
    console.error("Save customer error:", error);
    showToast("Customer was not saved. Please check Firebase rules and console error.", "error");
  }
}

function renderCustomers() {
  const table = $("customerTable");
  const search = $("searchInput").value.toLowerCase().trim();

  table.innerHTML = "";

  const filteredCustomers = customers.filter((customer) => {
    const name = (customer.name || "").toLowerCase();
    const phone = customer.phone || "";
    return name.includes(search) || phone.includes(search);
  });

  if (filteredCustomers.length === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="8" class="empty-row">No customer found</td>
      </tr>
    `;
    updateDashboard();
    return;
  }

  filteredCustomers.forEach((customer, index) => {
    const originalIndex = customers.findIndex((c) => c.firebaseId === customer.firebaseId);
    const totalPaid = customer.payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const remaining = customer.openingBalance - totalPaid;

    table.innerHTML += `
      <tr>
        <td>${index + 1}</td>
        <td>${customer.name}</td>
        <td>${customer.phone || "N/A"}</td>
        <td>Rs. ${customer.openingBalance}</td>
        <td>Rs. ${totalPaid}</td>
        <td>Rs. ${remaining}</td>
        <td>${customer.notes || "N/A"}</td>
        <td>
          <button class="view-btn" data-action="view" data-index="${originalIndex}">View</button>
          <button class="pay-btn" data-action="view" data-index="${originalIndex}">Payment</button>
          <button class="edit-btn" data-action="edit" data-index="${originalIndex}">Edit</button>
          <button class="delete-btn" data-action="delete" data-index="${originalIndex}">Delete</button>
        </td>
      </tr>
    `;
  });

  updateDashboard();
}

function viewCustomer(index) {
  const customer = customers[index];
  if (!customer) return;

  const totalPaid = customer.payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const remaining = customer.openingBalance - totalPaid;

  const paymentRows = customer.payments.map((payment, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>Rs. ${payment.amount}</td>
      <td>${payment.date}</td>
      <td>${payment.note || "N/A"}</td>
    </tr>
  `).join("");

  $("customerModal").style.display = "flex";

  $("modalContent").innerHTML = `
    <div class="detail-grid">
      <div class="detail-card">Name<br>${customer.name}</div>
      <div class="detail-card">Phone<br>${customer.phone || "N/A"}</div>
      <div class="detail-card">Opening Balance<br>Rs. ${customer.openingBalance}</div>
      <div class="detail-card">Total Paid<br>Rs. ${totalPaid}</div>
      <div class="detail-card">Remaining<br>Rs. ${remaining}</div>
      <div class="detail-card">Notes<br>${customer.notes || "N/A"}</div>
    </div>

    <p><strong>Address:</strong> ${customer.address || "N/A"}</p>

    <h3>Add Payment</h3>

    <div class="modal-payment-box">
      <input type="number" id="modalPaymentAmount" placeholder="Enter payment amount">
      <input type="text" id="modalPaymentNote" placeholder="Payment note optional">
      <button class="pay-btn" id="savePaymentBtn" data-index="${index}">Save Payment</button>
    </div>

    <h3>Payment History</h3>

    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Amount</th>
          <th>Date</th>
          <th>Note</th>
        </tr>
      </thead>
      <tbody>
        ${paymentRows || `<tr><td colspan="4" class="empty-row">No payment history found</td></tr>`}
      </tbody>
    </table>
  `;
}

async function saveModalPayment(index) {
  const customer = customers[index];
  if (!customer) return;

  const amount = Number($("modalPaymentAmount").value);
  const note = $("modalPaymentNote").value.trim();

  if (!amount || amount <= 0) {
    alert("Please enter a valid payment amount");
    return;
  }

  const updatedPayments = [
    ...customer.payments,
    {
      amount,
      note,
      date: new Date().toLocaleDateString()
    }
  ];

  try {
    await updateDoc(doc(db, "customers", customer.firebaseId), {
      payments: updatedPayments
    });

    await loadCustomers();

    const updatedIndex = customers.findIndex((c) => c.firebaseId === customer.firebaseId);
    viewCustomer(updatedIndex);
  } catch (error) {
    console.error("Payment save error:", error);
    alert("Payment was not saved. Please check Firebase rules and console error.");
  }
}

function closeModal() {
  $("customerModal").style.display = "none";
}

function editCustomer(index) {
  const customer = customers[index];
  if (!customer) return;

  $("editId").value = customer.firebaseId;
  $("name").value = customer.name;
  $("phone").value = customer.phone;
  $("address").value = customer.address;
  $("openingBalance").value = customer.openingBalance;
  $("notes").value = customer.notes;

  $("formTitle").innerText = "Edit Customer";
  $("saveCustomerBtn").innerText = "Update Customer";
  $("cancelEditBtn").style.display = "inline-block";

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

async function deleteCustomer(index) {
  const customer = customers[index];
  if (!customer) return;

  if (!confirm("Are you sure you want to delete this customer?")) return;

  try {
    await deleteDoc(doc(db, "customers", customer.firebaseId));
    closeModal();
    await loadCustomers();
  } catch (error) {
    console.error("Delete customer error:", error);
    alert("Customer was not deleted. Please check Firebase rules and console error.");
  }
}

function clearForm() {
  $("editId").value = "";
  $("name").value = "";
  $("phone").value = "";
  $("address").value = "";
  $("openingBalance").value = "";
  $("notes").value = "";

  $("formTitle").innerText = "Add Customer";
  $("saveCustomerBtn").innerText = "Save Customer";
  $("cancelEditBtn").style.display = "none";
}

function updateDashboard() {
  let totalCredit = 0;
  let totalPaid = 0;

  customers.forEach((customer) => {
    totalCredit += Number(customer.openingBalance || 0);
    totalPaid += customer.payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  });

  $("totalCustomers").innerText = customers.length;
  $("totalCredit").innerText = totalCredit;
  $("totalPaid").innerText = totalPaid;
  $("outstanding").innerText = totalCredit - totalPaid;
}

function exportJSON() {
  const data = JSON.stringify(customers, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const link = document.createElement("a");

  link.href = URL.createObjectURL(blob);
  link.download = "digi-khata-backup.json";
  link.click();
}

function exportCSV() {
  let csv = "ID,Name,Phone,Address,Opening Balance,Total Paid,Remaining,Notes\n";

  customers.forEach((customer, index) => {
    const totalPaid = customer.payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const remaining = customer.openingBalance - totalPaid;

    csv += `${index + 1},"${customer.name}","${customer.phone}","${customer.address}",${customer.openingBalance},${totalPaid},${remaining},"${customer.notes}"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const link = document.createElement("a");

  link.href = URL.createObjectURL(blob);
  link.download = "digi-khata-customers.csv";
  link.click();
}

$("saveCustomerBtn").addEventListener("click", saveCustomer);
$("cancelEditBtn").addEventListener("click", clearForm);
$("searchInput").addEventListener("input", renderCustomers);
$("printBtn").addEventListener("click", () => window.print());
$("exportJsonBtn").addEventListener("click", exportJSON);
$("exportCsvBtn").addEventListener("click", exportCSV);
$("closeModalBtn").addEventListener("click", closeModal);

$("customerTable").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const index = Number(button.dataset.index);
  const action = button.dataset.action;

  if (action === "view") viewCustomer(index);
  if (action === "edit") editCustomer(index);
  if (action === "delete") deleteCustomer(index);
});

$("modalContent").addEventListener("click", (event) => {
  if (event.target.id === "savePaymentBtn") {
    saveModalPayment(Number(event.target.dataset.index));
  }
});

loadCustomers();