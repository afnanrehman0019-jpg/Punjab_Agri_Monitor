
// ==============================================
// PUNJAB AGRICULTURAL MONITORING SYSTEM
// Interactive NDVI Web GIS
// ==============================================

// 1. INITIALIZE MAP

const map = L.map("map", {
    zoomControl: true
}).setView([31.5, 72.5], 6);

map.attributionControl.setPrefix(false);


// 2. BASEMAPS

const osm = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
    }
);

const satellite = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
        attribution: "Tiles &copy; Esri",
        maxZoom: 19
    }
);

// Default basemap
osm.addTo(map);

const baseMaps = {
    "Street Map": osm,
    "Satellite Imagery": satellite
};


// 3. NDVI COLOUR CLASSIFICATION

function getNDVIColor(value) {

    if (!Number.isFinite(value) || value < -1 || value > 1) {
        return "transparent";
    }

    if (value < 0) return "#2166ac";
    if (value < 0.2) return "#ffffff";
    if (value < 0.3) return "#ffff66";
    if (value < 0.4) return "#fdae61";
    if (value < 0.5) return "#b8e186";
    if (value < 0.6) return "#4daf4a";

    return "#006837";
}


// 4. LOAD NDVI GEOTIFF

async function loadNDVI() {

    const status = document.querySelector(".map-status");

    try {

        status.textContent = "● LOADING NDVI...";

        const response = await fetch(
            "assets/Punjab_NDVI_2025_2026.tif"
        );

        if (!response.ok) {
            throw new Error("NDVI GeoTIFF could not be found.");
        }

        const arrayBuffer = await response.arrayBuffer();

        const georaster = await parseGeoraster(arrayBuffer);

        console.log("NDVI GeoTIFF loaded:", georaster);

        const ndviLayer = new GeoRasterLayer({

            georaster: georaster,

            opacity: 0.78,

            resolution: 256,

            pixelValuesToColorFn: function(values) {

                const value = values[0];

                return getNDVIColor(value);
            }

        });

        ndviLayer.addTo(map);

        console.log("NDVI layer displayed successfully.");

        map.fitBounds(ndviLayer.getBounds());

        return ndviLayer;

    } catch (error) {

        console.error("NDVI loading error:", error);

        status.textContent = "● NDVI LOAD ERROR";

        throw error;
    }
}


async function loadBoundary() {

    const response = await fetch(
        "data/Punjab_Boundary.geojson"
    );

    if (!response.ok) {
        throw new Error("Boundary file not found");
    }

    const data = await response.json();

    const punjabFeatures = data.features.filter(feature => {

        const properties = feature.properties;

        return Object.values(properties).some(value =>
            String(value).toLowerCase().trim() === "punjab"
        );

    });

    if (punjabFeatures.length === 0) {
        throw new Error("Punjab boundary not found in GeoJSON");
    }

    const boundaryLayer = L.geoJSON(
        {
            type: "FeatureCollection",
            features: punjabFeatures
        },
        {
            style: {
                color: "#173c2b",
                weight: 2.5,
                fillOpacity: 0
            }
        }
    );

    boundaryLayer.addTo(map);

    return boundaryLayer;
}


// 6. NDVI LEGEND

const legend = L.control({
    position: "bottomright"
});

legend.onAdd = function() {

    const div = L.DomUtil.create("div", "ndvi-legend");

    div.innerHTML = `
        <h4>NDVI LEGEND</h4>

        <div class="legend-row">
            <span style="background:#2166ac"></span>
            Below 0: Water / negative values
        </div>

        <div class="legend-row">
            <span style="background:#ffffff"></span>
            0.0 – 0.2: Bare / sparse vegetation
        </div>

        <div class="legend-row">
            <span style="background:#ffff66"></span>
            0.2 – 0.3: Very sparse vegetation
        </div>

        <div class="legend-row">
            <span style="background:#fdae61"></span>
            0.3 – 0.4: Sparse vegetation
        </div>

        <div class="legend-row">
            <span style="background:#b8e186"></span>
            0.4 – 0.5: Moderate vegetation
        </div>

        <div class="legend-row">
            <span style="background:#4daf4a"></span>
            0.5 – 0.6: Healthy vegetation
        </div>

        <div class="legend-row">
            <span style="background:#006837"></span>
            Above 0.6: Dense vegetation
        </div>
    `;

    return div;
};

legend.addTo(map);


// 7. NORTH ARROW

const north = L.control({
    position: "topright"
});

north.onAdd = function() {

    const div = L.DomUtil.create("div", "north-arrow");

    div.innerHTML = `
        <strong>↑</strong>
        <span>N</span>
    `;

    return div;
};

north.addTo(map);


// 8. SCALE BAR

L.control.scale({
    position: "bottomleft",
    metric: true,
    imperial: false
}).addTo(map);


// 9. LOAD MAP DATA AND LAYER CONTROLS

async function initializeGIS() {

    try {

        const ndviLayer = await loadNDVI();

        const boundaryLayer = await loadBoundary();

        const overlayMaps = {
            "Punjab NDVI": ndviLayer,
            "Punjab Boundary": boundaryLayer
        };

        L.control.layers(
            baseMaps,
            overlayMaps,
            {
                collapsed: false
            }
        ).addTo(map);

        boundaryLayer.bringToFront();

        document.querySelector(".map-status").textContent =
            "● MAP LOADED SUCCESSFULLY";

    } catch (error) {

        console.error("Map initialization failed:", error);

        document.querySelector(".map-status").textContent =
            "● CHECK MAP DATA";

        alert(
            "Map data could not be loaded. " +
            "Please check your GeoTIFF and GeoJSON files."
        );
    }
}


// START APPLICATION

initializeGIS();
