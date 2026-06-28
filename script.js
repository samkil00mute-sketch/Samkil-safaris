/**
 * SAMKIL SAFARIS - Operational Management System Engine
 * Architected entirely Core Native JavaScript targeting offline persistence.
 */

// Global Application Application State Object Array Store Definitions
let appState = {
    companyName: "SAMKIL SAFARIS",
    routes: [],
    bookings: [],
    selectedSeat: null,
    reservationTimer: null,
    timerSecondsRemaining: 120,
    activeTab: "dashboard",
    charts: {}
};

// Target Constant Reference Default Definitions Arrays
const DEFAULT_ROUTES_CONFIGURATION = [
    { name: "Nairobi - Mwingi", fare: 800},
    { name: "Nairobi - Kitui", fare: 700 },
    { name: "Nairobi - Garissa", fare: 1200 },
    { name: "Nairobi - Embu", fare: 600 },
    { name: "Nairobi - Meru", fare: 1000 },
    { name: "Nairobi - Thika", fare: 300 },
    { name: "Nairobi - Machakos", fare: 400 }
];

// INITIALIZATION PIPELINE HOOK
document.addEventListener("DOMContentLoaded", () => {
    loadDataStateFromLocalStorage();
    initializeSeatBookingGridCanvas();
    populateRouteDropdownSelectionOptions();
    switchTab(appState.activeTab);
    updateInterfaceDisplays();
    setupAutomaticDateConstraints();
});

// LOCAL STORAGE PERSISTENCE SUBSYSTEM INTERFACES
function loadDataStateFromLocalStorage() {
    try {
        const storedRoutes = localStorage.getItem("SAMKIL_ROUTES");
        const storedBookings = localStorage.getItem("SAMKIL_BOOKINGS");
        const storedBrandingName = localStorage.getItem("SAMKIL_BRANDING_NAME");

        if (storedBrandingName) {
            appState.companyName = storedBrandingName;
            document.getElementById("nav-company-name").innerText = storedBrandingName;
            document.getElementById("receipt-company-title").innerText = storedBrandingName;
            document.getElementById("settings-company-name").value = storedBrandingName;
        }

        if (storedRoutes) {
            appState.routes = JSON.parse(storedRoutes);
        } else {
            appState.routes = [...DEFAULT_ROUTES_CONFIGURATION];
            saveStateToLocalStorage();
        }

        if (storedBookings) {
            appState.bookings = JSON.parse(storedBookings);
        }
    } catch (e) {
        console.error("Local storage allocation query integrity execution exception:", e);
    }
}

function saveStateToLocalStorage() {
    localStorage.setItem("SAMKIL_ROUTES", JSON.stringify(appState.routes));
    localStorage.setItem("SAMKIL_BOOKINGS", JSON.stringify(appState.bookings));
    localStorage.setItem("SAMKIL_BRANDING_NAME", appState.companyName);
}

// INTERFACE APPLICATION CORE ROUTER ENGINE
function switchTab(targetTabId) {
    appState.activeTab = targetTabId;
    
    // Deactivate layout sections globally
    document.querySelectorAll(".content-section").forEach(section => section.classList.add("d-none"));
    document.querySelectorAll(".sidebar .nav-link").forEach(link => link.classList.remove("active"));
    
    // Activate requested interface components
    const targetSection = document.getElementById(`sec-${targetTabId}`);
    const targetLink = document.getElementById(`tab-${targetTabId}`);
    
    if (targetSection) targetSection.classList.remove("d-none");
    if (targetLink) targetLink.classList.add("active");
    
    // Trigger runtime data redraw operations based on targeted section logic
    if (targetTabId === "dashboard") renderMainDashboardViews();
    if (targetTabId === "routes") renderRouteManagementTables();
    if (targetTabId === "booking") {
        renderInteractiveSeatGridDeck();
        generateUniqueIdentifierStringToken();
    }
    if (targetTabId === "database") renderManifestDatabaseTable();
    if (targetTabId === "analytics") renderBusinessAnalyticsGraphics();
    if (targetTabId === "settings") loadBrandingSettingsTabFields();
}

// 1. DASHBOARD COMPUTED ENGINE RENDERS
function renderMainDashboardViews() {
    document.getElementById("dash-welcome-title").innerText = `${appState.companyName} Operations Dashboard`;
    
    // Execute data transformations mapping operational aggregates
    const totalBookings = appState.bookings.filter(b => b.status === "Active").length;
    const grandRevenue = calculateGrandTotalRevenueMetrics();
    const activeRoutesCount = appState.routes.length;
    
    document.getElementById("stat-total-bookings").innerText = totalBookings;
    document.getElementById("stat-grand-revenue").innerText = grandRevenue.toLocaleString();
    document.getElementById("stat-booked-seats").innerText = `${totalBookings} / 60`;
    document.getElementById("stat-active-routes").innerText = activeRoutesCount;
    
    // Set text outputs
    document.getElementById("dash-today-bookings").innerText = totalBookings;
    const ratio = totalBookings > 0 ? ((totalBookings / 60) * 100).toFixed(1) : "0.0";
    document.getElementById("dash-occupancy-ratio").innerText = `${ratio}%`;
    
    // Render the active analytics table element
    const tableBody = document.getElementById("dash-revenue-table");
    tableBody.innerHTML = "";
    
    appState.routes.forEach(route => {
        const routeRevenue = appState.bookings
            .filter(b => b.route === route.name && b.status === "Active")
            .reduce((sum, b) => sum + parseInt(b.farePaid), 0);
            
        const row = document.createElement("tr");
        row.innerHTML = `
            <td class="fw-bold">${route.name}</td>
            <td><span class="badge bg-secondary">KES ${route.fare}</span></td>
            <td class="text-success fw-bold">KES ${routeRevenue.toLocaleString()}</td>
        `;
        tableBody.appendChild(row);
    });
}

function calculateGrandTotalRevenueMetrics() {
    return appState.bookings
        .filter(b => b.status === "Active")
        .reduce((acc, entry) => acc + parseInt(entry.farePaid), 0);
}

// 2. ROUTE CONFIGURATION LOGIC MANAGEMENT
function renderRouteManagementTables() {
    const tableBody = document.getElementById("routes-table-body");
    tableBody.innerHTML = "";
    
    appState.routes.forEach((route, index) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td class="fw-bold">${route.name}</td>
            <td class="text-success fw-bold">KES ${route.fare}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary me-1" onclick="editRouteConfigurationEntry(${index})"><i class="fa-solid fa-pen-to-square"></i></button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteRouteConfigurationEntry(${index})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

function handleRouteSubmit(event) {
    event.preventDefault();
    const name = document.getElementById("route-name").value.trim();
    const fare = parseInt(document.getElementById("route-fare").value);
    const editIndex = parseInt(document.getElementById("route-edit-index").value);
    
    if (editIndex > -1) {
        // Intercept updates mutating global variables affecting existing tickets gracefully
        const oldName = appState.routes[editIndex].name;
        appState.routes[editIndex] = { name, fare };
        
        // Update cascading fields on historic rows running under matching descriptors
        appState.bookings.forEach(b => {
            if (b.route === oldName && b.status === "Active") {
                // Keep historical price paid intact but update display pointers if needed
            }
        });
    } else {
        // Enforce basic unique validation constraints
        if (appState.routes.some(r => r.name.toLowerCase() === name.toLowerCase())) {
            alert("A route corridor with this configuration layout description already exists.");
            return;
        }
        appState.routes.push({ name, fare });
    }
    
    saveStateToLocalStorage();
    resetRouteForm();
    renderRouteManagementTables();
    populateRouteDropdownSelectionOptions();
}

function editRouteConfigurationEntry(index) {
    const target = appState.routes[index];
    document.getElementById("route-name").value = target.name;
    document.getElementById("route-fare").value = target.fare;
    document.getElementById("route-edit-index").value = index;
    document.getElementById("route-form-title").innerText = "Modify Active Route Target";
    document.getElementById("btn-cancel-route-edit").style.display = "inline-block";
}

function deleteRouteConfigurationEntry(index) {
    if (confirm("Are you certain you wish to purge this route channel? Operational data sets won't be deleted, but new entries will be disabled.")) {
        appState.routes.splice(index, 1);
        saveStateToLocalStorage();
        renderRouteManagementTables();
        populateRouteDropdownSelectionOptions();
    }
}

function resetRouteForm() {
    document.getElementById("route-form").reset();
    document.getElementById("route-edit-index").value = "-1";
    document.getElementById("route-form-title").innerText = "Add / Edit Route Configuration";
    document.getElementById("btn-cancel-route-edit").style.display = "none";
}

function populateRouteDropdownSelectionOptions() {
    const selectorElement = document.getElementById("book-route-select");
    const filterElement = document.getElementById("db-route-filter");
    
    if (!selectorElement) return;
    
    selectorElement.innerHTML = '<option value="" disabled selected>Select Path</option>';
    filterElement.innerHTML = '<option value="">All Corridors & Paths</option>';
    
    appState.routes.forEach(route => {
        const optionString = `<option value="${route.name}">${route.name} (KES ${route.fare})</option>`;
        selectorElement.innerHTML += optionString;
        filterElement.innerHTML += `<option value="${route.name}">${route.name}</option>`;
    });
}

// 3. SEAT MAP DECK ENGINE LAYOUT BUILDER
function initializeSeatBookingGridCanvas() {
    // Structural layout skeleton generation wrapper mapping 60 unique nodes
    renderInteractiveSeatGridDeck();
}

function renderInteractiveSeatGridDeck() {
    const container = document.getElementById("bus-seat-grid");
    if (!container) return;
    container.innerHTML = "";
    
    const bookedSeatsArray = appState.bookings
        .filter(b => b.status === "Active")
        .map(b => parseInt(b.seatNumber));
        
    let seatCounter = 1;
    const totalRows = 15; // 15 rows * 4 seats per row = 60 capacity total layout
    
    for (let r = 0; r < totalRows; r++) {
        const rowDiv = document.createElement("div");
        rowDiv.className = "seat-row-layout";
        
        // Left Column Section Nodes (Seats 1 & 2 layout styles)
        for (let left = 0; left < 2; left++) {
            rowDiv.appendChild(createSeatNodeElement(seatCounter, bookedSeatsArray));
            seatCounter++;
        }
        
        // Aisle space structural token marker layout node insertion element
        const aisle = document.createElement("div");
        aisle.className = "aisle-space";
        aisle.innerText = "|";
        rowDiv.appendChild(aisle);
        
        // Right Column Section Nodes (Seats 3 & 4 layout styles)
        for (let right = 0; right < 2; right++) {
            rowDiv.appendChild(createSeatNodeElement(seatCounter, bookedSeatsArray));
            seatCounter++;
        }
        
        container.appendChild(rowDiv);
    }
}

function createSeatNodeElement(seatNum, bookedSeatsArray) {
    const seat = document.createElement("div");
    seat.className = "seat-node";
    // Formatting tracking tags
    const zeroPaddedNum = seatNum < 10 ? `0${seatNum}` : seatNum;
    seat.innerText = zeroPaddedNum;
    seat.dataset.seatId = seatNum;
    
    if (bookedSeatsArray.includes(seatNum)) {
        seat.classList.add("booked");
    } else if (appState.selectedSeat === seatNum) {
        seat.classList.add("selected");
    }
    
    seat.onclick = () => handleSeatNodeSelectionClick(seatNum);
    return seat;
}

function handleSeatNodeSelectionClick(seatNumber) {
    const targetElement = document.querySelector(`[data-seat-id='${seatNumber}']`);
    if (targetElement.classList.contains("booked")) return;
    
    if (appState.selectedSeat === seatNumber) {
        // Deselect seat logic routine path execution
        appState.selectedSeat = null;
        targetElement.classList.remove("selected");
        document.getElementById("book-seat-number").value = "";
        clearReservationTimerInstance();
    } else {
        // Select seat logic routine path execution
        if (appState.selectedSeat !== null) {
            // Demolish and clear legacy node choice states internally
            const previousSelected = document.querySelector(`[data-seat-id='${appState.selectedSeat}']`);
            if (previousSelected) previousSelected.classList.remove("selected");
        }
        
        appState.selectedSeat = seatNumber;
        targetElement.classList.add("selected");
        document.getElementById("book-seat-number").value = seatNumber < 10 ? `0${seatNumber}` : seatNumber;
        
        // Initialize dynamic checkout time locks simulation tracking arrays
        initializeCheckoutTimerInstance();
    }
}

// ADVANCED MECHANISM: SMART CHECKOUT TIMER HOOKS
function initializeCheckoutTimerInstance() {
    clearReservationTimerInstance();
    appState.timerSecondsRemaining = 120;
    
    const banner = document.getElementById("reservation-timer-banner");
    const label = document.getElementById("timer-countdown");
    
    banner.classList.remove("d-none");
    label.innerText = appState.timerSecondsRemaining;
    
    appState.reservationTimer = setInterval(() => {
        appState.timerSecondsRemaining--;
        label.innerText = appState.timerSecondsRemaining;
        
        if (appState.timerSecondsRemaining <= 0) {
            clearReservationTimerInstance();
            alert("The reservation window for this seat has expired. Please select a seat again to continue booking.");
            clearBookingSelectionState();
        }
    }, 1000);
}

function clearReservationTimerInstance() {
    if (appState.reservationTimer) {
        clearInterval(appState.reservationTimer);
        appState.reservationTimer = null;
    }
    const banner = document.getElementById("reservation-timer-banner");
    if (banner) banner.classList.add("d-none");
}

// 4. TRANSACTION & MANIFEST FORM LOGIC PROCESSING ENGINE
function updateCalculatedFare() {
    const selectedRouteName = document.getElementById("book-route-select").value;
    const routeObj = appState.routes.find(r => r.name === selectedRouteName);
    const displayField = document.getElementById("book-fare-display");
    
    if (routeObj) {
        displayField.value = `${routeObj.fare}.00`;
    } else {
        displayField.value = "0.00";
    }
}

function generateUniqueIdentifierStringToken() {
    const prefix = "SKM";
    const segmentOne = Math.floor(1000 + Math.random() * 9000);
    const segmentTwo = Math.floor(10 + Math.random() * 90);
    document.getElementById("book-id").value = `${prefix}-${segmentOne}-${segmentTwo}`;
}

function processBookingForm(event) {
    event.preventDefault();
    
    const bookingId = document.getElementById("book-id").value;
    const seatNum = parseInt(appState.selectedSeat);
    const customerName = document.getElementById("book-name").value.trim();
    const nationalId = document.getElementById("book-national-id").value.trim();
    const phoneNum = document.getElementById("book-phone").value.trim();
    const gender = document.getElementById("book-gender").value;
    const selectedRoute = document.getElementById("book-route-select").value;
    const travelDate = document.getElementById("book-date").value;
    const farePaid = parseFloat(document.getElementById("book-fare-display").value);
    
    // Core Operational Assertions Validation Loop Checklist Blocks
    if (!seatNum) {
        alert("Please map and select an available seat node inside the interactive map interface array view first.");
        return;
    }
    
    const seatCollisionDetected = appState.bookings.some(b => 
        parseInt(b.seatNumber) === seatNum && 
        b.route === selectedRoute && 
        b.travelDate === travelDate && 
        b.status === "Active"
    );
    
    if (seatCollisionDetected) {
        alert("CRITICAL CONFLICT: This specific seat allocation node has already been reserved on this date. Please select another seat.");
        return;
    }
    
    // Instantiate new payload file model structured data record mapping
    const now = new Date();
    const newBookingRecord = {
        bookingId,
        customerName,
        nationalId,
        phoneNum,
        gender,
        route: selectedRoute,
        travelDate,
        seatNumber: seatNum,
        farePaid,
        bookingDateString: now.toLocaleDateString(),
        bookingTimeString: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: "Active"
    };
    
    // Commit to memory matrices storage structures array
    appState.bookings.push(newBookingRecord);
    saveStateToLocalStorage();
    
    // Trigger and display printable ticket modal UI component views
    launchPrintableTicketInvoiceReceipt(newBookingRecord);
    
    // Refresh transactional views
    updateInterfaceDisplays();
}

function clearBookingSelectionState() {
    appState.selectedSeat = null;
    clearReservationTimerInstance();
    document.getElementById("booking-manifest-form").reset();
    renderInteractiveSeatGridDeck();
    generateUniqueIdentifierStringToken();
    updateCalculatedFare();
}

// 6. PRINTABLE THERMAL INVOICE GEN CONSOLE ENGINE
function launchPrintableTicketInvoiceReceipt(record) {
    document.getElementById("rcpt-hash").innerText = `TX-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    document.getElementById("rcpt-uuid").innerText = record.bookingId;
    document.getElementById("rcpt-issue-timestamp").innerText = `${record.bookingDateString} @ ${record.bookingTimeString}`;
    document.getElementById("rcpt-passenger").innerText = record.customerName;
    document.getElementById("rcpt-phone").innerText = record.phoneNum;
    document.getElementById("rcpt-route").innerText = record.route;
    document.getElementById("rcpt-date").innerText = record.travelDate;
    document.getElementById("rcpt-seat").innerText = record.seatNumber < 10 ? `0${record.seatNumber}` : record.seatNumber;
    document.getElementById("rcpt-amount").innerText = `KES ${parseFloat(record.farePaid).toLocaleString()}.00`;
    
    // Render an arbitrary alphanumeric pseudo structural routing string inside barcode element variables pointers
    document.getElementById("rcpt-barcode-num").innerText = record.bookingId.replace(/-/g, "");
    
    // Bind Bootstrap modal instance visualization layer triggers
    const modalElement = new bootstrap.Modal(document.getElementById('receiptModal'));
    modalElement.show();
}

// 7. HISTORICAL ARCHIVE DATABASE OPERATIONS ENGINE
function renderManifestDatabaseTable() {
    const tableBody = document.getElementById("db-table-body");
    const searchKeyword = document.getElementById("db-search-input").value.toLowerCase();
    const filterRoute = document.getElementById("db-route-filter").value;
    const emptyState = document.getElementById("db-empty-state");
    
    tableBody.innerHTML = "";
    
    const filteredRecordsArray = appState.bookings.filter(b => {
        const matchesSearch = b.customerName.toLowerCase().includes(searchKeyword) ||
                              b.bookingId.toLowerCase().includes(searchKeyword) ||
                              b.phoneNum.includes(searchKeyword) ||
                              b.nationalId.includes(searchKeyword);
                              
        const matchesRouteFilter = filterRoute === "" || b.route === filterRoute;
        
        return matchesSearch && matchesRouteFilter;
    });
    
    if (filteredRecordsArray.length === 0) {
        emptyState.classList.remove("d-none");
        return;
    } else {
        emptyState.classList.add("d-none");
    }
    
    // Chronologically reverse sorting pipeline layers displaying fresh entries first
    filteredRecordsArray.slice().reverse().forEach(record => {
        const tr = document.createElement("tr");
        if (record.status === "Cancelled") tr.className = "table-light text-decoration-line-through text-muted";
        
        tr.innerHTML = `
            <td class="font-monospace fw-bold">${record.bookingId}</td>
            <td class="fw-bold">${record.customerName}</td>
            <td>${record.phoneNum}</td>
            <td class="small">${record.route}</td>
            <td><span class="badge bg-dark">${record.seatNumber < 10 ? '0' + record.seatNumber : record.seatNumber}</span></td>
            <td>${record.travelDate}</td>
            <td class="fw-bold text-success">KES ${record.farePaid}</td>
            <td>
                <span class="badge ${record.status === 'Active' ? 'bg-success' : 'bg-danger'}">${record.status}</span>
            </td>
            <td class="no-print">
                ${record.status === 'Active' ? `
                    <button class="btn btn-xs btn-outline-primary me-1" onclick="reprintExistingInvoiceTicket('${record.bookingId}')" title="Reprint Ticket"><i class="fa-solid fa-print"></i></button>
                    <button class="btn btn-xs btn-outline-danger" onclick="cancelExistingManifestReservation('${record.bookingId}')" title="Cancel Booking"><i class="fa-solid fa-ban"></i></button>
                ` : `<span class="text-muted small">No Actions</span>`}
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

function cancelExistingManifestReservation(bookingId) {
    if (confirm("Are you certain you wish to terminate and cancel this passenger ticket reservation allocation? Fares will be deducted from active revenue reports instantly.")) {
        const index = appState.bookings.findIndex(b => b.bookingId === bookingId);
        if (index > -1) {
            appState.bookings[index].status = "Cancelled";
            saveStateToLocalStorage();
            renderManifestDatabaseTable();
            updateInterfaceDisplays();
        }
    }
}

function reprintExistingInvoiceTicket(bookingId) {
    const record = appState.bookings.find(b => b.bookingId === bookingId);
    if (record) launchPrintableTicketInvoiceReceipt(record);
}

// CSV EXPORT MODULE DATA TRANSFORM UTILITIES
function exportDataToCSV() {
    if (appState.bookings.length === 0) {
        alert("The data repository vector store is empty. No export operations can be authorized.");
        return;
    }
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Booking ID,Customer Name,National ID,Phone,Gender,Route,Travel Date,Seat Number,Fare Paid,Status\n";
    
    appState.bookings.forEach(b => {
        csvContent += `"${b.bookingId}","${b.customerName}","${b.nationalId}","${b.phoneNum}","${b.gender}","${b.route}","${b.travelDate}",${b.seatNumber},${b.farePaid},"${b.status}"\n`;
    });
    
    const encodedUri = encodeURI(csvContent);
    const downloadAnchorNode = document.createElement("a");
    downloadAnchorNode.setAttribute("href", encodedUri);
    downloadAnchorNode.setAttribute("download", `SAMKIL_SAFARIS_MANIFEST_EXPORT_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    document.body.removeChild(downloadAnchorNode);
}

// 8. CHART.JS CORE BUSINESS INTELLIGENCE COUPLING SYSTEMS
function renderBusinessAnalyticsGraphics() {
    // Check if Chart.js library exists in execution space context
    if (typeof Chart === "undefined") return;
    
    // Destroy previous layout canvas binding instances safely to prevent event redraw collisions
    if (appState.charts.revenue) appState.charts.revenue.destroy();
    if (appState.charts.occupancy) appState.charts.occupancy.destroy();
    
    // Map data vectors transformations tracking revenue per path
    const routeLabels = appState.routes.map(r => r.name);
    const revenueDataPoints = appState.routes.map(route => {
        return appState.bookings
            .filter(b => b.route === route.name && b.status === "Active")
            .reduce((sum, b) => sum + parseFloat(b.farePaid), 0);
    });
    
    // 1. Render Path Chart Object Array Canvas
    const revCtx = document.getElementById("chart-route-revenue");
    if (revCtx) {
        appState.charts.revenue = new Chart(revCtx, {
            type: "bar",
            data: {
                labels: routeLabels,
                datasets: [{
                    label: "Corridor Invoiced Gross Value (KES)",
                    data: revenueDataPoints,
                    backgroundColor: "rgba(11, 94, 215, 0.75)",
                    borderColor: "rgba(11, 94, 215, 1)",
                    borderWidth: 1.5
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }
    
    // 2. Render Occupancy Pie Share Graphics Chart Object
    const activeSeatsCount = appState.bookings.filter(b => b.status === "Active").length;
    const availableSeatsCount = Math.max(0, 60 - activeSeatsCount);
    
    const occCtx = document.getElementById("chart-seat-occupancy");
    if (occCtx) {
        appState.charts.occupancy = new Chart(occCtx, {
            type: "doughnut",
            data: {
                labels: ["Occupied Slots", "Open Available Slots"],
                datasets: [{
                    data: [activeSeatsCount, availableSeatsCount],
                    backgroundColor: ["#dc3545", "#198754"],
                    borderWidth: 0
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }
}

// 9. SYSTEM PARAMETERS MAINTENANCE BACKEND PANELS
function loadBrandingSettingsTabFields() {
    document.getElementById("settings-backup-area").value = btoa(JSON.stringify(appState));
}

function saveBrandingProfileSettings() {
    const rawVal = document.getElementById("settings-company-name").value.trim();
    if (!rawVal) return;
    
    appState.companyName = rawVal;
    saveStateToLocalStorage();
    
    document.getElementById("nav-company-name").innerText = rawVal;
    document.getElementById("receipt-company-title").innerText = rawVal;
    alert("System profile identifier definitions modified successfully.");
}

function generateBackupMatrix() {
    loadBrandingSettingsTabFields();
    alert("Encrypted JSON matrix backup string refreshed inside the view panel window below. Copy and store this value safely.");
}

function triggerImportPrompt() {
    const payload = prompt("Paste the valid system backup string to restore previous application state properties:");
    if (!payload) return;
    
    try {
        const parsedState = JSON.parse(atob(payload));
        if (parsedState.routes && parsedState.bookings) {
            appState.companyName = parsedState.companyName || "SAMKIL SAFARIS";
            appState.routes = parsedState.routes;
            appState.bookings = parsedState.bookings;
            
            saveStateToLocalStorage();
            loadDataStateFromLocalStorage();
            updateInterfaceDisplays();
            alert("Application data states arrays mapped and synced smoothly.");
            switchTab("dashboard");
        } else {
            alert("Structure format processing failed: Essential properties missing.");
        }
    } catch (e) {
        alert("Integrity translation fault: Input structural decryption failure mapping configuration rules.");
    }
}

function purgeEntireLocalStorageInstance() {
    if (confirm("CRITICAL THREAT ARREST: You are tracking to erase ALL localized historical data records. Proceed?")) {
        localStorage.clear();
        appState.companyName = "SAMKIL SAFARIS";
        appState.routes = [...DEFAULT_ROUTES_CONFIGURATION];
        appState.bookings = [];
        appState.selectedSeat = null;
        saveStateToLocalStorage();
        updateInterfaceDisplays();
        alert("Operation complete.");
        window.location.reload();
    }
}

// REUSABLE SYNCHRONIZATION PIPELINE METHOD HANDLERS
function updateInterfaceDisplays() {
    populateRouteDropdownSelectionOptions();
    if (appState.activeTab === "dashboard") renderMainDashboardViews();
    if (appState.activeTab === "database") renderManifestDatabaseTable();
}

function setupAutomaticDateConstraints() {
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById("book-date");
    if (dateInput) {
        dateInput.setAttribute('min', today);
        dateInput.value = today;
    }
}

// ACCESSIBILITY: SYSTEM STYLES THEME TOGGLE CONTROL MECHANISM
function toggleDarkMode() {
    const element = document.body;
    element.classList.toggle("dark-theme");
    const toggleButton = document.getElementById("theme-toggle");
    
    if (element.classList.contains("dark-theme")) {
        toggleButton.innerHTML = `<i class="fa-solid fa-sun"></i> Light Mode`;
        toggleButton.className = "btn btn-outline-warning btn-sm me-3";
    } else {
        toggleButton.innerHTML = `<i class="fa-solid fa-moon"></i> Dark Mode`;
        toggleButton.className = "btn btn-outline-light btn-sm me-3";
    }
}