class TimelineVisualization {
    constructor() {
        this.data = [];
        this.minDate = null;
        this.maxDate = null;
        this.container = document.getElementById('timelineContainer');
        this.tooltip = document.getElementById('tooltip');
        this.stackEntries = false;

        this.init();
    }

    init() {
        // Load sample data
        document.getElementById('loadSample').addEventListener('click', () => {
            this.loadSampleData();
        });

        // File input handler
        document.getElementById('dataFile').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                this.loadCSV(file);
            }
        });

        // Stack entries checkbox
        document.getElementById('stackEntries').addEventListener('change', (e) => {
            this.stackEntries = e.target.checked;
            this.render();
        });

        // Load sample data on page load
        try {
            this.loadSampleData();
        } catch (error) {
            console.error('Initialization error:', error);
            this.showError(`Initialization error: ${error.message}`);
        }
    }

    loadSampleData() {
        // Embedded sample data to avoid fetch/CORS/caching issues
        const sampleData = `Category,Entry Title,Start Date,End Date,Description
Living,New York,2010-01-15,2015-06-30,"Lived in Manhattan, worked as a software engineer"
Living,San Francisco,2015-07-01,2020-03-15,"Moved to SF for a new job opportunity"
Living,London,2020-03-16,,"Currently living in London, working remotely"
Education,High School,2006-09-01,2010-06-15,Graduated from Lincoln High School
Education,University,2010-09-01,2014-05-20,Studied Computer Science at State University
Work,Internship,2013-06-01,2013-08-31,Summer internship at Tech Corp
Work,Junior Developer,2014-07-01,2016-12-31,First full-time job as junior developer
Work,Senior Developer,2017-01-01,2020-02-28,Promoted to senior developer role
Work,Lead Engineer,2020-03-01,,"Current role as lead engineer"`;

        try {
            this.parseCSV(sampleData);
            this.render();
        } catch (error) {
            console.error('Error loading sample data:', error);
            this.showError(`Error: ${error.message}. Please check the browser console for details.`);
        }
    }

    async loadCSV(file) {
        try {
            const text = await file.text();
            this.parseCSV(text);
            this.render();
        } catch (error) {
            console.error('Error loading CSV file:', error);
            this.showError(`Error loading file: ${error.message}. Please check the browser console for details.`);
        }
    }

    parseCSV(text) {
        const lines = text.trim().split('\n');
        if (lines.length < 2) {
            throw new Error('CSV file must have at least a header and one data row');
        }

        // Parse header line properly (handling quoted values)
        // Try parsing with our CSV parser first, fallback to simple split if needed
        let headerLine;
        try {
            headerLine = this.parseCSVLine(lines[0]);
        } catch (e) {
            // Fallback to simple comma split for headers (usually don't have quotes)
            headerLine = lines[0].split(',');
        }
        const headers = headerLine.map(h => h.trim()).filter(h => h.length > 0);

        // Debug: log headers
        console.log('Parsed headers:', headers);

        // Validate headers (case-insensitive, more flexible matching)
        const headerMap = {};
        headers.forEach((h, i) => {
            const lower = h.toLowerCase().replace(/\s+/g, ' ').trim(); // Normalize whitespace

            // Category: must contain "category"
            if (lower.includes('category') && headerMap.category === undefined) {
                headerMap.category = i;
            }
            // Title: must contain both "entry" and "title", or just "title" if it's standalone
            if (headerMap.title === undefined) {
                if ((lower.includes('entry') && lower.includes('title')) ||
                    (lower === 'title' && !lower.includes('start') && !lower.includes('end'))) {
                    headerMap.title = i;
                }
            }
            // Start Date: must contain both "start" and "date"
            if (lower.includes('start') && lower.includes('date') && headerMap.startDate === undefined) {
                headerMap.startDate = i;
            }
            // End Date: must contain both "end" and "date"
            if (lower.includes('end') && lower.includes('date') && headerMap.endDate === undefined) {
                headerMap.endDate = i;
            }
            // Description: optional, contains "description" or "desc"
            if ((lower.includes('description') || lower === 'desc') && headerMap.description === undefined) {
                headerMap.description = i;
            }
        });

        // Debug: log header map
        console.log('Header map:', headerMap);
        console.log('Required headers found:', {
            category: headerMap.category !== undefined,
            title: headerMap.title !== undefined,
            startDate: headerMap.startDate !== undefined,
            endDate: headerMap.endDate !== undefined
        });

        if (headerMap.category === undefined || headerMap.title === undefined ||
            headerMap.startDate === undefined || headerMap.endDate === undefined) {
            throw new Error(`CSV must contain columns: Category, Entry Title, Start Date, End Date. Found headers: ${headers.join(', ')}`);
        }

        this.data = [];
        this.minDate = null;
        this.maxDate = null;

        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            // Parse CSV line (handling quoted values)
            const values = this.parseCSVLine(line);

            const category = values[headerMap.category]?.trim();
            const title = values[headerMap.title]?.trim();
            const startDateStr = values[headerMap.startDate]?.trim();
            const endDateStr = values[headerMap.endDate]?.trim();
            const description = headerMap.description ? (values[headerMap.description]?.trim() || '') : '';

            if (!category || !title || !startDateStr) continue;

            const startDate = new Date(startDateStr);
            let endDate = endDateStr ? new Date(endDateStr) : new Date(); // Use current date if empty

            if (isNaN(startDate.getTime())) continue;
            if (isNaN(endDate.getTime())) endDate = new Date();

            // Update min/max dates
            if (!this.minDate || startDate < this.minDate) {
                this.minDate = new Date(startDate);
            }
            if (!this.maxDate || endDate > this.maxDate) {
                this.maxDate = new Date(endDate);
            }

            this.data.push({
                category,
                title,
                startDate,
                endDate,
                description,
                ongoing: !endDateStr || endDateStr.trim() === ''
            });
        }

        // Add some padding to the date range
        const padding = (this.maxDate - this.minDate) * 0.05;
        this.minDate = new Date(this.minDate.getTime() - padding);
        this.maxDate = new Date(this.maxDate.getTime() + padding);
    }

    parseCSVLine(line) {
        const values = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            const nextChar = i < line.length - 1 ? line[i + 1] : '';

            if (char === '"') {
                // Handle escaped quotes ("")
                if (nextChar === '"' && inQuotes) {
                    current += '"';
                    i++; // Skip next quote
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                values.push(current);
                current = '';
            } else {
                current += char;
            }
        }
        values.push(current);

        return values;
    }

    render() {
        if (this.data.length === 0) {
            this.container.innerHTML = '<div class="empty-state"><h2>No data to display</h2><p>Please load a CSV file with timeline data.</p></div>';
            return;
        }

        // Color palette
        const colorPalette = [
            '#667eea', // Purple
            '#f5576c', // Pink
            '#4facfe', // Blue
            '#43e97b', // Green
            '#fee140', // Yellow
            '#30cfd0', // Teal
            '#ff9a9e', // Light pink
            '#fcb69f', // Orange
            '#ea4c89', // Red-pink
            '#764ba2', // Dark purple
        ];

        // Create a map of entry titles to colors (same title = same color)
        const titleColorMap = {};
        let colorIndex = 0;

        // Group data by category and preserve order of appearance
        const categories = {};
        const categoryOrder = [];
        this.data.forEach(entry => {
            if (!categories[entry.category]) {
                categories[entry.category] = [];
                categoryOrder.push(entry.category); // Track order of first appearance
            }
            categories[entry.category].push(entry);

            // Assign color to title if not already assigned
            if (!titleColorMap[entry.title]) {
                titleColorMap[entry.title] = colorPalette[colorIndex % colorPalette.length];
                colorIndex++;
            }
        });

        // Use categories in order of appearance
        const sortedCategories = categoryOrder;

        // Calculate date range
        const totalDays = (this.maxDate - this.minDate) / (1000 * 60 * 60 * 24);

        // Render each category
        this.container.innerHTML = '';

        sortedCategories.forEach(category => {
            const trackDiv = document.createElement('div');
            trackDiv.className = 'timeline-track';

            // Header
            const header = document.createElement('div');
            header.className = 'timeline-header';
            header.innerHTML = `<div class="timeline-category">${category}</div>`;
            trackDiv.appendChild(header);

            // Timeline axis
            const axis = document.createElement('div');
            axis.className = 'timeline-axis';
            axis.style.position = 'relative';

            // Add year markers
            this.addYearMarkers(axis);

            // Prepare entries with calculated positions
            const entriesWithPositions = categories[category].map(entry => {
                const startDays = (entry.startDate - this.minDate) / (1000 * 60 * 60 * 24);
                const endDays = (entry.endDate - this.minDate) / (1000 * 60 * 60 * 24);
                const duration = endDays - startDays;

                const leftPercent = (startDays / totalDays) * 100;
                const widthPercent = (duration / totalDays) * 100;

                return {
                    entry,
                    leftPercent,
                    widthPercent,
                    startDays,
                    endDays
                };
            });

            // Sort entries by start date
            entriesWithPositions.sort((a, b) => a.startDays - b.startDays);

            // Stack overlapping entries vertically (if enabled)
            let stacks;
            if (this.stackEntries) {
                stacks = [];
                entriesWithPositions.forEach(item => {
                    let placed = false;
                    for (let stack of stacks) {
                        // Check if this entry doesn't overlap with ANY entry in this stack
                        const noOverlap = stack.every(existingItem => {
                            return item.startDays >= existingItem.endDays || item.endDays <= existingItem.startDays;
                        });
                        if (noOverlap) {
                            stack.push(item);
                            placed = true;
                            break;
                        }
                    }
                    if (!placed) {
                        stacks.push([item]);
                    }
                });
            } else {
                // If stacking is disabled, put all entries in a single row
                stacks = [entriesWithPositions];
            }

            // Calculate maximum stack height for this category
            const maxStackHeight = stacks.length > 0 ? Math.max(...stacks.map(stack => stack.length)) : 1;

            // Adjust axis height if needed (only when stacking is enabled)
            if (this.stackEntries && maxStackHeight > 1) {
                axis.style.minHeight = `${60 + (maxStackHeight - 1) * 35}px`;
            } else {
                axis.style.minHeight = '60px';
            }

            // Render entries with stacking
            stacks.forEach((stack, stackIndex) => {
                stack.forEach((item, itemIndex) => {
                    const entryDiv = document.createElement('div');
                    entryDiv.className = 'timeline-entry' + (item.entry.ongoing ? ' ongoing' : '');

                    // Calculate and display duration in title
                    const durationText = this.formatDuration(item.entry.startDate, item.entry.ongoing ? null : item.entry.endDate);
                    entryDiv.textContent = `${item.entry.title} (${durationText})`;

                    // Assign color based on entry title (same title = same color)
                    entryDiv.style.background = titleColorMap[item.entry.title];

                    // Position horizontally
                    entryDiv.style.left = `${item.leftPercent}%`;
                    entryDiv.style.width = `${item.widthPercent}%`;

                    // Position vertically based on stack position (35px per level)
                    if (this.stackEntries) {
                        entryDiv.style.top = `${itemIndex * 35}px`;
                    } else {
                        entryDiv.style.top = '0px';
                    }

                    // Add hover event
                    entryDiv.addEventListener('mouseenter', (e) => {
                        this.showTooltip(e, item.entry, entryDiv);
                    });

                    entryDiv.addEventListener('mouseleave', () => {
                        this.hideTooltip();
                    });

                    entryDiv.addEventListener('mousemove', (e) => {
                        this.updateTooltipPosition(e, entryDiv);
                    });

                    axis.appendChild(entryDiv);
                });
            });

            trackDiv.appendChild(axis);
            this.container.appendChild(trackDiv);
        });
    }

    addYearMarkers(axis) {
        const startYear = this.minDate.getFullYear();
        const endYear = this.maxDate.getFullYear();
        const totalDays = (this.maxDate - this.minDate) / (1000 * 60 * 60 * 24);

        // Add markers for each year
        for (let year = startYear; year <= endYear; year++) {
            const yearStart = new Date(year, 0, 1);
            if (yearStart < this.minDate) continue;
            if (yearStart > this.maxDate) break;

            const days = (yearStart - this.minDate) / (1000 * 60 * 60 * 24);
            const leftPercent = (days / totalDays) * 100;

            const marker = document.createElement('div');
            marker.className = 'year-marker';
            marker.textContent = year;
            marker.style.left = `${leftPercent}%`;
            axis.appendChild(marker);
        }
    }

    formatDuration(startDate, endDate) {
        const end = endDate || new Date();
        const years = end.getFullYear() - startDate.getFullYear();
        const months = end.getMonth() - startDate.getMonth();
        const days = end.getDate() - startDate.getDate();

        let totalMonths = years * 12 + months;
        if (days < 0) {
            totalMonths--;
        }

        const durationYears = Math.floor(totalMonths / 12);
        const durationMonths = totalMonths % 12;

        const parts = [];
        if (durationYears > 0) {
            parts.push(durationYears === 1 ? '1 year' : `${durationYears} years`);
        }
        if (durationMonths > 0) {
            parts.push(durationMonths === 1 ? '1 month' : `${durationMonths} months`);
        }

        if (parts.length === 0) {
            // Less than a month, show days
            const totalDays = Math.floor((end - startDate) / (1000 * 60 * 60 * 24));
            if (totalDays === 0) {
                return 'Less than a day';
            }
            return totalDays === 1 ? '1 day' : `${totalDays} days`;
        }

        return parts.join(', ');
    }

    showTooltip(event, entry, entryElement) {
        const startDateStr = entry.startDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });

        const endDateStr = entry.ongoing
            ? 'Present'
            : entry.endDate.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

        const duration = this.formatDuration(entry.startDate, entry.ongoing ? null : entry.endDate);

        this.tooltip.innerHTML = `
            <div class="tooltip-title">${entry.title}</div>
            <div class="tooltip-date">${startDateStr} - ${endDateStr}</div>
            <div class="tooltip-duration">Duration: ${duration}</div>
            ${entry.description ? `<div class="tooltip-description">${entry.description}</div>` : ''}
        `;

        // Make tooltip visible first to get accurate dimensions
        this.tooltip.classList.add('visible');

        // Force a reflow to ensure tooltip is rendered and get accurate dimensions
        void this.tooltip.offsetWidth;

        // Position after tooltip is visible and rendered
        this.updateTooltipPosition(event, entryElement);
    }

    hideTooltip() {
        this.tooltip.classList.remove('visible');
        // Don't set inline visibility - let CSS handle it
    }

    updateTooltipPosition(event, entryElement) {
        if (!entryElement) {
            // Fallback to mouse position if no entry element
            const containerRect = this.container.getBoundingClientRect();
            this.tooltip.style.left = `${event.clientX - containerRect.left + 5}px`;
            this.tooltip.style.top = `${event.clientY - containerRect.top - 5}px`;
            return;
        }

        // Get all bounding rectangles
        const tooltipRect = this.tooltip.getBoundingClientRect();
        const containerRect = this.container.getBoundingClientRect();
        const entryRect = entryElement.getBoundingClientRect();

        // Calculate entry center X position relative to the container
        const entryCenterX = entryRect.left + (entryRect.width / 2);

        // Center tooltip horizontally on the entry center
        let left = entryCenterX - (tooltipRect.width / 2);

        // Position tooltip 8px above the entry
        let top = entryRect.top + window.scrollY - tooltipRect.height - 8;

        // Adjust if tooltip goes off screen to the right
        const maxLeft = containerRect.width - tooltipRect.width - 10;
        if (left > maxLeft) {
            left = maxLeft;
        }

        // Adjust if tooltip goes off screen to the left
        if (left < 10) {
            left = 10;
        }

        // Adjust if tooltip goes off screen at the top - show below instead
        if (top < 10) {
            top = entryRect.bottom - containerRect.top + 8;
        }

        // Apply position
        this.tooltip.style.left = `${Math.round(left)}px`;
        this.tooltip.style.top = `${Math.round(top)}px`;
    }

    showError(message) {
        this.container.innerHTML = `<div class="empty-state"><h2>Error</h2><p>${message}</p></div>`;
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    try {
        new TimelineVisualization();
    } catch (error) {
        console.error('Failed to initialize timeline:', error);
        const container = document.getElementById('timelineContainer');
        if (container) {
            container.innerHTML = `<div class="empty-state"><h2>Error</h2><p>Failed to initialize: ${error.message}</p><p>Check the browser console for details.</p></div>`;
        }
    }
});

