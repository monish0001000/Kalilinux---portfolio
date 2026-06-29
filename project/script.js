
document.addEventListener("DOMContentLoaded", () => {
    // Register GSAP ScrollTrigger
    gsap.registerPlugin(ScrollTrigger);

    console.log("Script loaded and DOM ready");

    const canvas = document.getElementById("hero-canvas");
    if (!canvas) {
        console.error("Canvas element #hero-canvas not found!");
        return;
    }

    const context = canvas.getContext("2d");
    const frameCount = 176;
    const currentFrame = { index: 0 };
    const images = [];
    let imagesLoaded = 0;

    let lastRenderedIndex = -1;

    // Render function: simulates object-fit: cover
    const render = () => {
        // Optimization: Don't re-draw if frame hasn't changed
        const index = Math.round(currentFrame.index);

        // Prevent redundant rendering
        if (index === lastRenderedIndex) return;

        const img = images[index];
        if (!img || !img.complete) return;

        // Clear canvas
        context.clearRect(0, 0, canvas.width, canvas.height);

        // Calculate aspect ratios
        const canvasRatio = canvas.width / canvas.height;
        const imgRatio = img.width / img.height;

        let drawWidth, drawHeight, offsetX, offsetY;

        // Cover logic to maintain aspect ratio
        if (imgRatio > canvasRatio) {
            drawHeight = canvas.height;
            drawWidth = img.width * (canvas.height / img.height);
            offsetX = (canvas.width - drawWidth) / 2;
            offsetY = 0;
        } else {
            drawWidth = canvas.width;
            drawHeight = img.height * (canvas.width / img.width);
            offsetX = 0;
            offsetY = (canvas.height - drawHeight) / 2;
        }

        // Optional: Disable smoothing for performance if needed, though high-quality assets might need it.
        // context.imageSmoothingEnabled = false; 

        context.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
        lastRenderedIndex = index; // Update last rendered frame
    };

    // Preload Images
    const preloadImages = () => {
        console.log(`Starting preload of ${frameCount} frames...`);
        for (let i = 0; i < frameCount; i++) {
            // ZERO PADDING: Ensure 3 digits (e.g., 000, 010, 100)
            const paddedIndex = String(i).padStart(3, '0');
            const img = new Image();

            // PATH VERIFICATION
            const src = `images/frame/frame_${paddedIndex}_delay-0.04s.webp`;

            img.src = src;

            // Performance: Use decode() to process image off-main-thread
            if ('decode' in img) {
                img.decode()
                    .then(() => {
                        handleImageLoad(img, src);
                    })
                    .catch((err) => {
                        console.error(`Decode error for ${src}:`, err);
                        // Fallback: still count it or try to continue? 
                        // If decode fails, it might still render, so we treat it as loaded but warn.
                        handleImageLoad(img, src);
                    });
            } else {
                // Fallback for older browsers
                img.onload = () => handleImageLoad(img, src);
            }

            img.onerror = () => {
                console.error(`ERROR: Failed to load image at ${src}`);
            };

            images.push(img);
        }
    };

    const handleImageLoad = (img, src) => {
        imagesLoaded++;
        // INITIAL RENDER: Draw loading frame immediately
        if (imagesLoaded === 1) {
            console.log(`First image loaded: ${src}`);
            // Force resize to set canvas dims before first draw
            handleResize();
        }

        if (imagesLoaded === frameCount) {
            console.log("All 176 images preloaded successfully.");
        }
    };

    // Resize handling
    const handleResize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        lastRenderedIndex = -1; // Force redraw
        render(); // Re-render current frame on resize
    };

    window.addEventListener("resize", handleResize);

    // Initial Start
    handleResize();
    preloadImages();

    // GSAP Animation Logic
    /*
      Scroll Mapping:
      0%   -> Frame 0
      ~33% -> Frame 75
      ~66% -> Frame 106
      100% -> Frame 175
    */

    const tl = gsap.timeline({
        scrollTrigger: {
            trigger: ".scrolly-container",
            start: "top top",
            end: "bottom bottom",
            scrub: 1, // Momentum effect
            mask: true,
            markers: false, // Set to true for debugging
            snap: {
                snapTo: [0, 0.3333, 0.6666, 1], // Snap to these progress values
                duration: { min: 0.2, max: 0.6 }, // Fast, snappy duration range
                ease: "power1.inOut"
            }
        },
        onUpdate: () => {
            // Update index
            currentFrame.index = Math.round(currentFrame.index);
            render();
        }
    });

    tl.to(currentFrame, {
        index: 75,
        ease: "none",
        duration: 33
    })
        .to(currentFrame, {
            index: 106,
            ease: "none",
            duration: 33
        })
        .to(currentFrame, {
            index: 175,
            ease: "none",
            duration: 34
        });

    // --- Phantom Navbar Logic ---
    const navbar = document.querySelector(".navbar");
    window.addEventListener("scroll", () => {
        if (window.scrollY > 5) { // Small threshold
            navbar.style.opacity = "0";
            navbar.style.pointerEvents = "none";
        } else {
            navbar.style.opacity = "1";
            navbar.style.pointerEvents = "auto";
        }
    });

    // --- Stacking Cards Elastic Transition ---
    // We select all stacking cards (Layer 2, Layer 3...)
    const stackCards = gsap.utils.toArray(".stack-card");

    stackCards.forEach((card, i) => {
        // We want an elastic entry when the card scrolls into view
        const content = card.querySelector(".card-content");

        gsap.fromTo(card,
            {
                scaleY: 1.3, // Stretched vertically
                transformOrigin: "top center"
            },
            {
                scaleY: 1, // Snap back to normal
                ease: "elastic.out(1, 0.75)",
                duration: 1.5,
                scrollTrigger: {
                    trigger: card,
                    start: "top 90%", // Start animation when top of card hits 90% of viewport height
                    toggleActions: "play none none reverse"
                }
            }
        );

        // Counter-stretch content to prevent text distortion
        gsap.fromTo(content,
            {
                scaleY: 1 / 1.3, // Inverse scale
                transformOrigin: "top center"
            },
            {
                scaleY: 1,
                ease: "elastic.out(1, 0.75)",
                duration: 1.5,
                scrollTrigger: {
                    trigger: card,
                    start: "top 90%",
                    toggleActions: "play none none reverse"
                }
            }
        );
    });
});
