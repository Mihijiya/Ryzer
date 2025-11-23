// Get the modal
const signupModal = document.getElementById("signupModal");

// Get the sign-up button
const signUpButton = document.querySelector(".sign-up-btn");

// Show modal on click
signUpButton.addEventListener("click", function() {
    signupModal.style.display = "flex";
});

// Close modal when clicking outside the content
signupModal.addEventListener("click", function(event) {
    if (event.target === signupModal) {
        signupModal.style.display = "none";
    }
});

// Handle form submit
const signupForm = document.getElementById("signupForm");

signupForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;

    console.log("Name:", name);
    console.log("Email:", email);

    // Close modal
    signupModal.style.display = "none";
});
// Buttons
const createBtn = document.getElementById("createBtn");
const analyzeBtn = document.getElementById("analyzeBtn");
const templateBtn = document.getElementById("templateBtn");

// Button click actions
function showPage(pageId) {
    document.querySelectorAll('.fullscreen-page').forEach(page => {
        page.style.display = 'none'; // Hide all
    });
    document.getElementById('signupModal').style.display = 'block';

}

createBtn.addEventListener("click", () => showPage('createPage'));
analyzeBtn.addEventListener("click", () => showPage('analyzePage'));
templateBtn.addEventListener("click", () => showPage('templatePage'));
document.querySelectorAll('.close-page').forEach(button => {
    button.addEventListener('click', () => {
        button.closest('.fullscreen-page').style.display = 'none';
    });
});

// Function to refresh the page when logo is clicked
function refreshPage() {
    window.location.reload(true);  // Forces a hard reload of the page
}
function showContent() {
    const content = document.getElementById("getStartedContent");
    
    // Toggle the visibility of the content
    if (content.style.display === "none") {
        content.style.display = "block"; // Show the content
    } else {
        content.style.display = "none"; // Hide the content
    }
}
function showModal() {
    document.getElementById("getStartedModal").style.display = "flex";
}

function closeModal(event) {
    document.getElementById("getStartedModal").style.display = "none";
}