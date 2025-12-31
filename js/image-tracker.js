const N = 10;

export class ImageTracker {
    constructor(width, height, callback) {
        let _this = this;

        this._width = width;
        this._height = height;

        this.valid = false;

        ImageTrackerWASM().then(function (Module) {
            console.log("WASM module loaded.");
            _this.onWasmInit(Module);
            if (callback) callback();
        });
    }

    onWasmInit(Module) {
        this._Module = Module;

        this._init = this._Module.cwrap("initAR", "number", ["number", "number", "number"]);
        this._resetTracking = this._Module.cwrap("resetTracking", "number", ["number", "number", "number"]);
        this._track = this._Module.cwrap("track", "number", ["number", "number", "number"]);

        this.imPtr = this._Module._malloc(this._width * this._height);
    }

    addRefIm(refIm, refImWidth, refImHeight) {
        return new Promise((resolve, reject) => {
            this.refImPtr = this._Module._malloc(refIm.length);
            this._Module.HEAPU8.set(refIm, this.refImPtr);
            this._init(this.refImPtr, refImWidth, refImHeight);
            resolve();
        });
    }

    parseResult(ptr) {
        const valid = this._Module.getValue(ptr, "i8");
        const dataPtr = this._Module.getValue(ptr + 4, "*");
        let data = new Float64Array(this._Module.HEAPF64.buffer, dataPtr, 17);

        const h = data.slice(0, 9);
        const warped = data.slice(9, 17);

        return {
            valid: valid,
            H: h,
            corners: warped
        };
    }

    resetTracking(im) {
        this._Module.HEAPU8.set(im, this.imPtr);
        const res = this._resetTracking(this.imPtr, this._width, this._height);

        const resObj = this.parseResult(res);
        this.valid = resObj.valid;
        return resObj;
    }

    // track(im) {
    //     // reset tracking if homography is no longer valid
    //     if (!this.valid) {
    //         return this.resetTracking(im, this._width, this._height);
    //     }
    
    //     // Update memory with the current image frame
    //     this._Module.HEAPU8.set(im, this.imPtr);
    
    //     // Perform the tracking
    //     const res = this._track(this.imPtr, this._width, this._height);
    
    //     // Parse the result to check if the image is detected
    //     const resObj = this.parseResult(res);
    //     this.valid = resObj.valid;
    
    //     // Get the video container and iframe elements
    //     const videoContainer = document.getElementById('videoContainer');
    //     const iframe = document.getElementById('arElem');
    
    //     if (resObj.valid) {
    //         // Image is detected, show the container and load the video
    //         videoContainer.style.display = "block";
    //         if (iframe.src === "") {
    //             iframe.src = "https://www.youtube.com/embed/QpbJwad6v_s?autoplay=1&enablejsapi=1"; // Load the video URL
    //         }
    //     } else {
    //         // Image is not detected, hide the container
    //         videoContainer.style.display = "none";
    //         iframe.src = "";  // Unload the video to stop it from playing
    //     }
    
    //     // Return the tracking result
    //     return resObj;
    // }
    // track(im) {
    //     // reset tracking if homography is no longer valid
    //     if (!this.valid) {
    //         return this.resetTracking(im, this._width, this._height);
    //     }
    
    //     // Update memory with the current image frame
    //     this._Module.HEAPU8.set(im, this.imPtr);
    
    //     // Perform the tracking
    //     const res = this._track(this.imPtr, this._width, this._height);
    
    //     // Parse the result to check if the image is detected
    //     const resObj = this.parseResult(res);
    //     this.valid = resObj.valid;
    
    //     // Get the video element
    //     const video = document.getElementById('arElem');
    
    //     if (resObj.valid) {
    //         // Image is detected, show the video and play it
    //         video.style.display = "block";
    //         if (video.paused) {
    //             video.play();  // Play the video if it's not already playing
    //         }
    //     } else {
    //         // Image is not detected, hide the video and pause it
    //         video.style.display = "none";
    //         if (!video.paused) {
    //             video.pause();  // Pause the video if it's playing
    //         }
    //     }
    
    //     // Return the tracking result
    //     return resObj;
    // }
    track(im) {
        // Reset tracking if homography is no longer valid
        if (!this.valid) {
            return this.resetTracking(im, this._width, this._height);
        }
    
        // Update memory with the current image frame
        this._Module.HEAPU8.set(im, this.imPtr);
    
        // Perform the tracking
        const res = this._track(this.imPtr, this._width, this._height);
    
        // Parse the result to check if the image is detected
        const resObj = this.parseResult(res);
        this.valid = resObj.valid;
    
        // Get the video element
        const video = document.getElementById('arElem');
    
        if (resObj.valid) {
            // Image is detected: show the video and play it
            if (video.style.display !== "block") {
                video.style.display = "block"; // Display video if hidden
            }
            if (video.paused) {
                video.play(); // Play the video if it's not already playing
            }
        } else {
            // Image is not detected: hide the video and pause it
            if (video.style.display !== "none") {
                video.style.display = "none"; // Hide the video if visible
            }
            if (!video.paused) {
                video.pause(); // Pause the video if it's currently playing
            }
        }
    
        // Return the tracking result
        return resObj;
    }        
}
