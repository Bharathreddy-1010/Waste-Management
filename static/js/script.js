document.addEventListener("DOMContentLoaded", () => {

    // --- Green Coin Logic ---
    const getCoinBalance = () => {
        const balance = localStorage.getItem('greenCoinBalance');
        return 100;
    };

    const updateCoinBalance = (newBalance) => {
        localStorage.setItem('greenCoinBalance', newBalance);
        const balanceAmountEl = document.getElementById('balance-amount');
        if (balanceAmountEl) {
            balanceAmountEl.textContent = newBalance;
        }
    };

    const addCoinsForReport = (formElement) => {
        if (!formElement) return;
        formElement.addEventListener('submit', async () => {
            await new Promise(resolve => setTimeout(resolve, 1500));
            const reportMsg = formElement.querySelector('.msg, #reportMessage, #reportMsg');
            if (reportMsg && reportMsg.textContent.includes('successfully') && reportMsg.dataset.coinsAwarded !== 'true') {
                let currentBalance = getCoinBalance();
                currentBalance += 10;
                updateCoinBalance(currentBalance);
                reportMsg.dataset.coinsAwarded = 'true';
                const confirmation = document.createElement('div');
                confirmation.textContent = `+10 Green Coins earned for your report! 🪙`;
                confirmation.style.cssText = 'color: var(--dark-green); font-weight: bold; margin-top: 10px;';
                const oldConfirmation = reportMsg.parentNode.querySelector('.coin-confirmation');
                if (oldConfirmation) oldConfirmation.remove();
                confirmation.classList.add('coin-confirmation');
                reportMsg.parentNode.appendChild(confirmation);
            }
        });
    };

    // --- Shop Page Logic ---
    const orderModal = document.getElementById('orderModal');
    if (orderModal) {
        // (This contains the full shop logic as provided in the previous step)
        const buyButtons = document.querySelectorAll('.buy-btn');
        const purchaseMessage = document.getElementById('purchase-message');
        const closeModalBtn = document.querySelector('.close-order-btn');
        const orderForm = document.getElementById('orderForm');

        const openOrderModal = (productName, productPrice) => {
            document.getElementById('modal-product-name').textContent = productName;
            document.getElementById('modal-product-price').value = productPrice;
            orderModal.style.display = 'flex';
        };
        const closeOrderModal = () => {
            orderModal.style.display = 'none';
            orderForm.reset();
            document.getElementById('order-message').textContent = '';
        };

        closeModalBtn.addEventListener('click', closeOrderModal);
        buyButtons.forEach(button => {
            button.addEventListener('click', (event) => {
                const productCard = event.target.closest('.product-card');
                const productName = productCard.querySelector('h4').textContent;
                const priceEl = productCard.querySelector('.product-price');
                const price = parseInt(priceEl.getAttribute('data-price'));
                let currentBalance = getCoinBalance();
                purchaseMessage.textContent = '';
                if (currentBalance >= price) {
                    openOrderModal(productName, price);
                } else {
                    purchaseMessage.textContent = 'Not enough coins for this item.';
                    purchaseMessage.style.color = 'var(--hazardous-waste)';
                }
            });
        });
        orderForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const submitBtn = orderForm.querySelector('button[type="submit"]');
            const originalBtnHTML = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = `<div class="spinner"></div>`;
            document.getElementById('order-message').textContent = '';
            const orderDetails = {
                productName: document.getElementById('modal-product-name').textContent,
                productPrice: parseInt(document.getElementById('modal-product-price').value),
                userName: document.getElementById('userName').value,
                userAddress: document.getElementById('userAddress').value,
                userPhone: document.getElementById('userPhone').value,
            };
            try {
                const response = await fetch('http://127.0.0.1:8000/api/send-order-email/', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(orderDetails)
                });
                const result = await response.json();
                if (response.ok) {
                    let currentBalance = getCoinBalance();
                    currentBalance -= orderDetails.productPrice;
                    updateCoinBalance(currentBalance);
                    closeOrderModal();
                    purchaseMessage.textContent = 'Order placed successfully! Confirmation sent.';
                    purchaseMessage.style.color = 'var(--primary-green)';
                } else {
                    document.getElementById('order-message').textContent = `Error: ${result.error || 'Failed to place order'}`;
                }
            } catch (error) {
                document.getElementById('order-message').textContent = 'Network Error. Is the Python server running?';
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHTML;
            }
        });
    }

    // --- Photo Report Logic (Citizen Portal) ---
    const reportPhotoForm = document.getElementById('reportPhotoForm');
    if (reportPhotoForm) {
        // (This contains the full photo report logic as provided in the previous step)
        const takePhotoBtn = document.getElementById('takePhotoBtn');
        const uploadPhotoBtn = document.getElementById('uploadPhotoBtn');
        const photoInput = document.getElementById('photoInput');
        const uploadInput = document.getElementById('uploadInput');
        const locationInput = document.getElementById('locationInput');
        const locationText = document.getElementById('locationText');
        const fileNameDisplay = document.getElementById('fileNameDisplay');
        const reportMessage = document.getElementById('reportMessage');
        let currentLocation = 'Location not available';

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    currentLocation = `${position.coords.latitude}, ${position.coords.longitude}`;
                    locationText.textContent = `Enabled (${currentLocation})`;
                    locationInput.value = currentLocation;
                },
                (error) => { console.error("Error getting geolocation:", error); locationText.textContent = "Disabled (Permission Denied)"; },
                { enableHighAccuracy: true }
            );
        } else {
            locationText.textContent = "Disabled (Browser Not Supported)";
        }
        takePhotoBtn.addEventListener('click', () => photoInput.click());
        uploadPhotoBtn.addEventListener('click', () => uploadInput.click());
        const handleFileChange = (event) => {
            if (event.target.files.length > 0) { fileNameDisplay.textContent = `Selected: ${event.target.files[0].name}`; }
            else { fileNameDisplay.textContent = ''; }
        };
        photoInput.addEventListener('change', handleFileChange);
        uploadInput.addEventListener('change', handleFileChange);
        reportPhotoForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const submitBtn = reportPhotoForm.querySelector('button[type="submit"]');
            const originalBtnHTML = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = `<div class="spinner"></div>`;
            const formData = new FormData();
            let fileToUpload = photoInput.files.length > 0 ? photoInput.files[0] : (uploadInput.files.length > 0 ? uploadInput.files[0] : null);
            if (!fileToUpload) {
                reportMessage.style.color = 'red';
                reportMessage.textContent = 'Please take or upload a photo.';
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHTML;
                return;
            }
            formData.append('photo', fileToUpload);
            formData.append('location', locationInput.value || currentLocation);
            reportMessage.textContent = '';
            try {
                const response = await fetch('http://127.0.0.1:8000/api/send-report/', { method: 'POST', body: formData });
                const result = await response.json();
                if (response.ok) {
                    reportMessage.style.color = 'var(--primary-green)';
                    reportMessage.textContent = result.message;
                    reportPhotoForm.reset();
                    fileNameDisplay.textContent = '';
                } else {
                    reportMessage.style.color = 'red';
                    reportMessage.textContent = `Error: ${result.error || 'Failed to send report.'}`;
                }
            } catch (error) {
                reportMessage.style.color = 'red';
                reportMessage.textContent = 'A network error occurred. Please try again.';
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHTML;
            }
        });
    }

    // --- Text Report Logic (report.html) ---
    const reportForm = document.getElementById('reportForm');
    if (reportForm) {
        reportForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const description = document.getElementById("problemDescription").value;
            const location = document.getElementById("location").value;
            const submitBtn = reportForm.querySelector('button[type="submit"]');
            const originalBtnHTML = submitBtn.innerHTML;
            const reportMsg = document.getElementById('reportMsg');

            submitBtn.disabled = true;
            submitBtn.innerHTML = `<div class="spinner"></div>`;
            reportMsg.className = "msg";
            reportMsg.innerHTML = "";

            try {
                const response = await fetch("http://127.0.0.1:8000/api/send-report/", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ description, location }),
                });
                if (!response.ok) { throw new Error(`HTTP error! Status: ${response.status}`); }
                const data = await response.json();
                reportMsg.innerHTML = `<i class="fas fa-check-circle"></i> ${data.message}`;
                reportMsg.classList.add("success");
                reportForm.reset();
            } catch (error) {
                reportMsg.innerHTML = `<i class="fas fa-exclamation-triangle"></i> Error sending report. Please try again.`;
                reportMsg.classList.add("error");
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHTML;
            }
        });
    }

    // --- Other features like Video Modals, Quizzes, etc. would go here ---
    // (Ensure you have the correct HTML elements on the respective pages for them to work)

    // --- INITIALIZE ALL ---
    updateCoinBalance(getCoinBalance());
    addCoinsForReport(document.getElementById('reportPhotoForm'));
    addCoinsForReport(document.getElementById('reportForm'));
    console.log("Smart Waste Management Dashboard Initialized!");


    // In script.js

    // --- Worker Portal Attendance Logic ---
    const attendanceBtn = document.getElementById('markAttendanceBtn');
    if (attendanceBtn) {
        // This function now only handles the click event without saving
        attendanceBtn.addEventListener('click', () => {
            // Change the button's appearance on click
            attendanceBtn.innerHTML = `<i class="fas fa-check-double"></i> Attendance Marked`;
            attendanceBtn.disabled = true;
            attendanceBtn.classList.remove('btn-primary');
            attendanceBtn.classList.add('btn-success');
        });
    }

    // In script.js



    // --- Worker Portal Route Logic ---
    const startRouteLinks = document.querySelectorAll('.start-route-link');
    if (startRouteLinks.length > 0) {
        startRouteLinks.forEach(link => {
            link.addEventListener('click', (event) => {
                event.preventDefault(); // Prevent the link from navigating normally

                // Simply open the new route map page
                window.location.href = '/maproute';
            });
        });
    }

    // In script.js

    // --- Worker Portal Route Completion Logic (Prototype Version) ---
    const completeLinks = document.querySelectorAll('.complete-route-link');
    if (completeLinks.length > 0) {
        completeLinks.forEach(link => {
            link.addEventListener('click', (event) => {
                event.preventDefault();

                // Find the parent route element
                const routeElement = event.target.closest('li');
                const routeStatusDiv = routeElement.querySelector('.route-status');

                // Simply change the HTML on click to show "completed"
                routeStatusDiv.innerHTML = `<span class="badge badge-green">completed</span>`;
            });
        });
    }


    // In script.js

    // --- Worker Portal Violation Reporting Logic ---
    const segregatedBtn = document.getElementById('segregatedBtn');
    const violationBtn = document.getElementById('violationBtn');
    const violationMessage = document.getElementById('violationMessage');

    if (segregatedBtn && violationBtn) {
        const handleViolationClick = (clickedBtn, otherBtn, message, isPositive) => {
            // Show confirmation message
            violationMessage.textContent = message;
            violationMessage.style.color = isPositive ? 'var(--primary-green)' : 'var(--hazardous-waste)';

            // Change the clicked button to show it's selected
            clickedBtn.innerHTML = `<i class="fas fa-check"></i> Recorded!`;

            // Disable both buttons and dim the one not clicked
            segregatedBtn.disabled = true;
            violationBtn.disabled = true;
            otherBtn.style.opacity = '0.5';

            // The timer that automatically resets the buttons has been removed.
        };

        segregatedBtn.addEventListener('click', () => {
            handleViolationClick(segregatedBtn, violationBtn, "Status 'Properly Segregated' recorded.", true);
        });

        violationBtn.addEventListener('click', () => {
            handleViolationClick(violationBtn, segregatedBtn, "Status 'Violation Found' recorded.", false);
        });
    }

    // --- Worker Portal QR Scanner Logic ---
    const openCameraBtn = document.getElementById('openCameraBtn');
    if (openCameraBtn) {
        const qrScannerModal = document.getElementById('qrScannerModal');
        const closeScannerBtn = document.getElementById('closeScannerBtn');
        const qrScanResult = document.getElementById('qr-scan-result');
        const lastCheckIn = document.getElementById('lastCheckIn');

        // Initialize the QR Code scanner
        const html5QrCode = new Html5Qrcode("qr-reader");

        const onScanSuccess = (decodedText, decodedResult) => {
            // This function is called when a QR code is successfully scanned.
            qrScanResult.textContent = "Scan Successful! Attendance Marked.";
            qrScanResult.style.color = 'var(--primary-green)';

            // Stop the camera
            html5QrCode.stop().catch(err => console.error("Failed to stop the scanner.", err));

            // Update the main page
            const currentTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            lastCheckIn.innerHTML = `<i class="fas fa-check"></i> Last check-in: ${currentTime} - Scanned`;

            // Close the modal after a short delay
            setTimeout(() => {
                qrScannerModal.style.display = 'none';
            }, 1500);
        };

        const onScanFailure = (error) => {
            // This function is called frequently, you can ignore it for the prototype.
            // console.warn(`QR Code scan error = ${error}`);
        };

        const startScanner = () => {
            qrScannerModal.style.display = 'flex';
            qrScanResult.textContent = ''; // Clear previous results

            // Start the camera. { facingMode: "environment" } tries to use the back camera on phones.
            html5QrCode.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 250, height: 250 } }, onScanSuccess, onScanFailure)
                .catch(err => {
                    console.error("Unable to start scanning.", err);
                    qrScanResult.textContent = "Error: Could not access camera.";
                    qrScanResult.style.color = 'var(--hazardous-waste)';
                });
        };

        const stopScanner = () => {
            html5QrCode.stop().then(ignore => {
                // Scanner stopped successfully.
            }).catch(err => {
                console.error("Failed to stop the scanner on close.", err);
            });
            qrScannerModal.style.display = 'none';
        };

        openCameraBtn.addEventListener('click', startScanner);
        closeScannerBtn.addEventListener('click', stopScanner);
    }
    // In script.js

    // --- Facilities Page Search Logic ---
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        const facilityCards = document.querySelectorAll('.facility-card');

        searchInput.addEventListener('input', (event) => {
            const searchTerm = event.target.value.toLowerCase();

            facilityCards.forEach(card => {
                // Get the text content from the facility's name and location
                const facilityName = card.querySelector('h4').textContent.toLowerCase();
                const facilityLocation = card.querySelector('.fa-map-marker-alt').parentElement.textContent.toLowerCase();

                // Check if the search term is present in the name or location
                if (facilityName.includes(searchTerm) || facilityLocation.includes(searchTerm)) {
                    // If it matches, make sure the card is visible
                    card.style.display = 'block';
                } else {
                    // If it doesn't match, hide the card
                    card.style.display = 'none';
                }
            });
        });
    }


    // --- Facilities Page Logic ---
    const facilityGrid = document.querySelector('.facilities-grid');
    if (facilityGrid) {
        const detailModal = document.getElementById('facilityDetailModal');
        const closeFacilityModalBtn = document.getElementById('closeFacilityModalBtn');

        // --- View Details Logic ---
        const viewDetailsBtns = document.querySelectorAll('.view-details-btn');
        viewDetailsBtns.forEach(btn => {
            btn.addEventListener('click', (event) => {
                const card = event.target.closest('.facility-card');

                // Populate modal with data from the card's data attributes
                document.getElementById('modal-facility-image').src = card.dataset.image;
                document.getElementById('modal-facility-name').textContent = card.dataset.name;
                document.getElementById('modal-facility-type').textContent = card.dataset.type;
                document.getElementById('modal-facility-hours').textContent = card.dataset.hours;
                document.getElementById('modal-facility-accepted').textContent = card.dataset.accepted;

                // Show the modal
                detailModal.style.display = 'flex';
            });
        });

        // --- Directions Logic ---
        const directionsBtns = document.querySelectorAll('.directions-btn');
        directionsBtns.forEach(btn => {
            btn.addEventListener('click', (event) => {
                event.preventDefault();
                const card = event.target.closest('.facility-card');
                const address = card.dataset.address;

                // Create the Google Maps URL
                const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

                // Open in a new tab
                window.open(googleMapsUrl, '_blank');
            });
        });

        // Close the details modal
        closeFacilityModalBtn.addEventListener('click', () => {
            detailModal.style.display = 'none';
        });
        window.addEventListener('click', (event) => {
            if (event.target == detailModal) {
                detailModal.style.display = 'none';
            }
        });
    }
    // --- Video Modal Logic (Citizen Portal) ---
    const videoModal = document.getElementById('videoModal');
    if (videoModal) {
        const videoModules = document.querySelectorAll('.video-module');
        const closeBtn = videoModal.querySelector('.close-btn');
        const youtubeVideo = document.getElementById('youtubeVideo');

        const openModal = (videoId) => {
            const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
            youtubeVideo.setAttribute('src', embedUrl);
            videoModal.style.display = 'flex';
        };
        const closeModal = () => {
            youtubeVideo.setAttribute('src', '');
            videoModal.style.display = 'none';
        };

        videoModules.forEach(module => {
            module.addEventListener('click', () => {
                const videoId = module.getAttribute('data-video-id');
                openModal(videoId);
            });
        });

        closeBtn.addEventListener('click', closeModal);
        window.addEventListener('click', (event) => {
            if (event.target == videoModal) {
                closeModal();
            }
        });
    }
    // In script.js

    // --- Quiz Modal Logic (Citizen Portal) ---
    const quizModal = document.getElementById('quizModal');
    if (quizModal) {
        const startQuizBtn = document.getElementById('startQuizBtn');
        const closeQuizBtn = quizModal.querySelector('.close-quiz-btn');
        const quizForm = document.getElementById('wasteQuizForm');
        const quizResultEl = document.getElementById('final-quiz-result');

        const openQuizModal = () => {
            quizModal.style.display = 'flex';
        };

        const closeQuizModal = () => {
            quizModal.style.display = 'none';
            quizForm.reset(); // Clear the form
            quizResultEl.textContent = ''; // Clear the result
        };

        startQuizBtn.addEventListener('click', openQuizModal);
        closeQuizBtn.addEventListener('click', closeQuizModal);

        // Close modal if user clicks outside
        window.addEventListener('click', (event) => {
            if (event.target == quizModal) {
                closeQuizModal();
            }
        });

        quizForm.addEventListener('submit', (event) => {
            event.preventDefault();

            const correctAnswers = {
                q1: 'b', q2: 'c', q3: 'b', q4: 'c', q5: 'b',
                q6: 'a', q7: 'b', q8: 'c', q9: 'b', q10: 'c'
            };

            let score = 0;
            const totalQuestions = Object.keys(correctAnswers).length;

            for (let i = 1; i <= totalQuestions; i++) {
                const questionName = 'q' + i;
                const userAnswer = quizForm.elements[questionName].value;
                if (userAnswer === correctAnswers[questionName]) {
                    score++;
                }
            }

            quizResultEl.textContent = `Your Score: ${score} out of ${totalQuestions}.`;
            if (score === totalQuestions) {
                quizResultEl.textContent += ' Excellent! You are a Green Champion! 🏆';
            }
        });
    }

});