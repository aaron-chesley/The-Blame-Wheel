// DOM Elements
const canvas = document.getElementById('wheelCanvas');
const ctx = canvas.getContext('2d');
const spinBtn = document.getElementById('spinBtn');
const nameInput = document.getElementById('nameInput');
const addBtn = document.getElementById('addBtn');
const clearBtn = document.getElementById('clearBtn');
const nameList = document.getElementById('nameList');
const modal = document.getElementById('resultModal');
const winnerNameDisplay = document.getElementById('winnerName');
const closeModalBtn = document.getElementById('closeModalBtn');

// State
let items = [];
let currentRotation = 0;
let isSpinning = false;
const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', 
    '#FFEEAD', '#D4A5A5', '#9B59B6', '#3498DB',
    '#E67E22', '#2ECC71'
];

// Constants
const WHEEL_RADIUS = canvas.width / 2;
const CENTER_X = canvas.width / 2;
const CENTER_Y = canvas.height / 2;

// --- Initialization ---

function init() {
    // Load from local storage
    const storedItems = localStorage.getItem('blameWheelItems');
    if (storedItems) {
        items = JSON.parse(storedItems);
    } else {
        // Default items if empty
        items = ['QA Team', 'The Intern', 'Legacy Code', 'Solar Flares', 'DNS'];
    }
    
    renderList();
    drawWheel();
}

// --- Wheel Drawing Logic ---

function drawWheel() {
    if (items.length === 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Draw empty wheel placeholder
        ctx.beginPath();
        ctx.arc(CENTER_X, CENTER_Y, WHEEL_RADIUS - 10, 0, 2 * Math.PI);
        ctx.fillStyle = '#333';
        ctx.fill();
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 5;
        ctx.stroke();
        
        ctx.fillStyle = '#aaa';
        ctx.font = '20px Roboto';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Add items to spin!', CENTER_X, CENTER_Y);
        return;
    }

    const arcSize = (2 * Math.PI) / items.length;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    items.forEach((item, index) => {
        const angle = index * arcSize;
        
        // Draw Segment
        ctx.beginPath();
        ctx.moveTo(CENTER_X, CENTER_Y);
        ctx.arc(CENTER_X, CENTER_Y, WHEEL_RADIUS - 10, angle, angle + arcSize);
        ctx.closePath();
        
        ctx.fillStyle = colors[index % colors.length];
        ctx.fill();
        ctx.strokeStyle = '#1a1a1d';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Draw Text
        ctx.save();
        ctx.translate(CENTER_X, CENTER_Y);
        ctx.rotate(angle + arcSize / 2);
        ctx.textAlign = "right";
        ctx.fillStyle = "#fff";
        ctx.font = "bold 18px Roboto";
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = 4;
        
        // Truncate text if too long
        let text = item;
        if (text.length > 18) text = text.substring(0, 15) + '...';
        
        ctx.fillText(text, WHEEL_RADIUS - 30, 5);
        ctx.restore();
    });

    // Draw Outer Rim
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, WHEEL_RADIUS - 10, 0, 2 * Math.PI);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.stroke();
}

// --- Spinning Logic ---

function spinWheel() {
    if (isSpinning || items.length === 0) return;

    isSpinning = true;
    spinBtn.disabled = true;

    // Calculate random extra rotation (between 5 and 10 full spins)
    // The wheel rotates clockwise, so increasing degrees.
    const extraSpins = 5 + Math.random() * 5;
    const extraDegrees = extraSpins * 360;
    
    // Randomize the landing position within the segment slightly to avoid line landings
    const randomOffset = Math.floor(Math.random() * 360);
    
    const newRotation = currentRotation + extraDegrees + randomOffset;
    
    // Apply CSS transform for smooth animation
    canvas.style.transform = `rotate(-${newRotation}deg)`; // Rotate counter-clockwise to simulate wheel spinning clockwise relative to pointer

    // Wait for animation to finish (matches CSS transition time: 5s)
    setTimeout(() => {
        isSpinning = false;
        spinBtn.disabled = false;
        currentRotation = newRotation;
        determineWinner(newRotation);
    }, 5000);
}

function determineWinner(rotation) {
    // Normalize rotation to 0-360
    const normalizedRotation = rotation % 360;
    
    // The pointer is at the top (270 degrees or -90 degrees in standard circle math),
    // but since we rotated the CANVAS counter-clockwise, the logical "top" 
    // moves clockwise through the array.
    
    const arcSize = 360 / items.length;
    
    // The pointer is fixed at the top (270 degrees / 3PI/2 radians).
    // The wheel rotates counter-clockwise via CSS transform: rotate(-Ndeg).
    // Effectively, the pointer moves CLOCKWISE along the wheel surface.
    // Formula: (PointerStartAngle + RotationAngle) % 360
    
    const winningAngle = (270 + normalizedRotation) % 360;
    const winningIndex = Math.floor(winningAngle / arcSize);
    
    // Note: The math above accounts for the pointer being at the TOP (90deg offset in canvas logic)
    // and the rotation direction.
    
    const winner = items[winningIndex];
    showResult(winner);
}

// --- UI Logic ---

function showResult(winner) {
    winnerNameDisplay.textContent = winner;
    modal.classList.remove('hidden');
    
    // Simple confetti-like effect (optional console log or visual tweak)
    // Could add canvas confetti here if library was imported
}

function renderList() {
    nameList.innerHTML = '';
    items.forEach((item, index) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${item}</span>
            <button class="delete-btn" onclick="removeItem(${index})">&times;</button>
        `;
        nameList.appendChild(li);
    });
    saveItems();
}

function addItem() {
    const name = nameInput.value.trim();
    if (name) {
        items.push(name);
        nameInput.value = '';
        renderList();
        drawWheel();
    }
}

window.removeItem = function(index) {
    if (isSpinning) return;
    items.splice(index, 1);
    renderList();
    drawWheel();
}

function saveItems() {
    localStorage.setItem('blameWheelItems', JSON.stringify(items));
}

// --- Event Listeners ---

spinBtn.addEventListener('click', spinWheel);

addBtn.addEventListener('click', addItem);

nameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addItem();
});

clearBtn.addEventListener('click', () => {
    if (isSpinning) return;
    if (confirm('Are you sure you want to clear the entire blame list?')) {
        items = [];
        renderList();
        drawWheel();
    }
});

closeModalBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
});

// Start
init();
