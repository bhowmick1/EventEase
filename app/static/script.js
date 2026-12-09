
const API = "/api";

let allEvents = [];
let selectedCategory = "All";

const eventGrid = document.getElementById("eventGrid");
const searchInput = document.getElementById("searchInput");


// SAFELY DISPLAY TEXT
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// LOAD EVENTS FROM DATABASE
async function loadEvents() {
    try {
        const response = await fetch(`${API}/events`);

        if (!response.ok) {
            throw new Error("Unable to load events");
        }

        allEvents = await response.json();

        renderEvents();
        loadAdminData();

    } catch (error) {
        eventGrid.innerHTML =
            "<p class='empty'>Unable to load events. Please try again.</p>";

        console.error(error);
    }
}


// DISPLAY EVENT CARDS
function renderEvents() {
    const search = searchInput.value.toLowerCase().trim();

    const filteredEvents = allEvents.filter(event => {

        const matchesSearch =
            event.name.toLowerCase().includes(search) ||
            event.category.toLowerCase().includes(search) ||
            event.venue.toLowerCase().includes(search);

        const matchesCategory =
            selectedCategory === "All" ||
            event.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    document.getElementById("eventCount").textContent =
        `${filteredEvents.length} EVENTS`;

    if (filteredEvents.length === 0) {
        eventGrid.innerHTML =
            "<p class='empty'>No events found. Try another search.</p>";
        return;
    }

    eventGrid.innerHTML = filteredEvents.map(event => `
        <article class="event-card">

            <div class="event-image">
                <img
                    src="${escapeHTML(event.image || "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=700")}"
                    alt="${escapeHTML(event.name)}"
                    loading="lazy"
                >

                <span class="event-category">
                    ${escapeHTML(event.category)}
                </span>
            </div>

            <div class="event-info">

                <h3>${escapeHTML(event.name)}</h3>

                <p class="event-meta">
                    📅 ${escapeHTML(event.date)}<br>
                    📍 ${escapeHTML(event.venue)}
                </p>

                <p class="event-meta">
                    ${escapeHTML(event.description)}
                </p>

                <div class="event-footer">
                    <strong>Free Entry</strong>

                    <button onclick="openRegistration(${event.id})">
                        Register →
                    </button>
                </div>

            </div>

        </article>
    `).join("");
}


// SEARCH
searchInput.addEventListener("input", renderEvents);


// CATEGORY FILTERS
document.querySelectorAll(".filter").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".filter").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        selectedCategory = button.dataset.category;

        renderEvents();
    });
});


// OPEN AND CLOSE ADMIN DASHBOARD
function toggleAdmin() {

    const admin = document.getElementById("adminSection");

    admin.classList.toggle("hidden");

    if (!admin.classList.contains("hidden")) {
        loadAdminData();
        admin.scrollIntoView({ behavior: "smooth" });
    }
}


// CREATE NEW EVENT
document.getElementById("eventForm").addEventListener("submit", async function(e) {

    e.preventDefault();

    const form = e.target;
    const button = form.querySelector("button[type='submit']");
    const message = document.getElementById("eventMessage");

    const formData = new FormData(form);

    const eventData = {
        name: formData.get("name").trim(),
        category: formData.get("category"),
        description: formData.get("description").trim(),
        date: formData.get("date"),
        venue: formData.get("venue").trim(),
        image: formData.get("image").trim()
    };

    button.disabled = true;
    button.textContent = "Creating...";

    message.textContent = "";

    try {

        const response = await fetch(`${API}/events`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(eventData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Event creation failed");
        }

        message.textContent = "Event created successfully!";
        message.style.color = "#22c55e";

        form.reset();

        await loadEvents();

    } catch (error) {

        message.textContent = error.message;
        message.style.color = "#ef4444";

        console.error(error);

    } finally {

        button.disabled = false;
        button.textContent = "Create Event +";
    }
});


// LOAD ADMIN DASHBOARD DATA
async function loadAdminData() {

    try {

        const [eventsResponse, registrationsResponse] =
            await Promise.all([
                fetch(`${API}/events`),
                fetch(`${API}/registrations`)
            ]);

        if (!eventsResponse.ok || !registrationsResponse.ok) {
            throw new Error("Unable to load dashboard");
        }

        const events = await eventsResponse.json();
        const registrations = await registrationsResponse.json();

        document.getElementById("totalEvents").textContent =
            events.length;

        document.getElementById("totalRegistrations").textContent =
            registrations.length;

        displayAdminEvents(events);
        displayRegistrations(registrations);

    } catch (error) {
        console.error(error);
    }
}


// DISPLAY EVENTS IN ADMIN PANEL
function displayAdminEvents(events) {

    const container = document.getElementById("adminEvents");

    if (events.length === 0) {
        container.innerHTML = "<p class='empty'>No events created yet.</p>";
        return;
    }

    container.innerHTML = events.map(event => `

        <div class="admin-event-item">

            <div>
                <strong>${escapeHTML(event.name)}</strong>
                <p>${escapeHTML(event.date)} · ${escapeHTML(event.venue)}</p>
            </div>

            <button onclick="deleteEvent(${event.id})">
                Delete
            </button>

        </div>

    `).join("");
}


// DELETE EVENT
async function deleteEvent(eventId) {

    const confirmed = confirm("Are you sure you want to delete this event?");

    if (!confirmed) return;

    try {

        const response = await fetch(`${API}/events/${eventId}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to delete event");
        }

        alert("Event deleted successfully!");

        await loadEvents();

    } catch (error) {
        alert(error.message);
    }
}


// DISPLAY ATTENDEE REGISTRATIONS
function displayRegistrations(registrations) {

    const container = document.getElementById("registrationList");

    if (registrations.length === 0) {
        container.innerHTML = "<p class='empty'>No registrations yet.</p>";
        return;
    }

    container.innerHTML = registrations.map(item => `

        <div class="admin-event-item">

            <div>
                <strong>${escapeHTML(item.user_name)}</strong>
                <p>${escapeHTML(item.email)}</p>
                <small>${escapeHTML(item.event_name)}</small>
            </div>

        </div>

    `).join("");
}


// OPEN REGISTRATION MODAL
function openRegistration(eventId) {

    const event = allEvents.find(item => item.id === eventId);

    if (!event) return;

    document.getElementById("eventId").value = eventId;

    document.getElementById("modalEventName").textContent =
        event.name;

    document.getElementById("formMessage").textContent = "";

    document.getElementById("registrationModal")
        .classList.remove("hidden");
}


// CLOSE REGISTRATION MODAL
function closeModal() {

    document.getElementById("registrationModal")
        .classList.add("hidden");

    document.getElementById("registrationForm").reset();
}


// REGISTER ATTENDEE
document.getElementById("registrationForm").addEventListener("submit", async function(e) {

    e.preventDefault();

    const message = document.getElementById("formMessage");

    const data = {
        user_name: document.getElementById("userName").value.trim(),
        email: document.getElementById("userEmail").value.trim(),
        event_id: Number(document.getElementById("eventId").value)
    };

    try {

        const response = await fetch(`${API}/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Registration failed");
        }

        message.textContent = "Registration successful!";
        message.style.color = "#22c55e";

        await loadAdminData();

        setTimeout(closeModal, 1200);

    } catch (error) {

        message.textContent = error.message;
        message.style.color = "#ef4444";
    }
});


// LOAD APPLICATION WHEN PAGE OPENS
loadEvents();
