# Timeline Visualization

An interactive web-based timeline visualization tool that displays chronological data as a stack of timelines. Each category gets its own timeline track, and entries are displayed as blocks with hover tooltips.

## Features

- **Dynamic Categories**: Automatically detects and displays all categories from your data
- **Interactive Tooltips**: Hover over any entry to see detailed information including dates and descriptions
- **Flexible Data Format**: Uses CSV files for easy editing
- **Modern UI**: Beautiful gradient design with smooth animations
- **Ongoing Events**: Special styling for entries without end dates (marked as "Present")

## Usage

1. **Open the visualization**: Simply open `index.html` in a web browser
2. **Load data**:
   - Click "Load Sample Data" to see an example
   - Or upload your own CSV file using the file input

## CSV Format

Your CSV file should have the following columns (headers are case-insensitive):

- **Category**: The timeline track/category name (e.g., "Living", "Work", "Education")
- **Entry Title**: The name/title of the entry
- **Start Date**: Start date in YYYY-MM-DD format
- **End Date**: End date in YYYY-MM-DD format (leave empty for ongoing events)
- **Description**: Optional description that appears in tooltips

### Example CSV:

```csv
Category,Entry Title,Start Date,End Date,Description
Living,New York,2010-01-15,2015-06-30,Lived in Manhattan, worked as a software engineer
Living,San Francisco,2015-07-01,2020-03-15,Moved to SF for a new job opportunity
Living,London,2020-03-16,,Currently living in London, working remotely
Work,Junior Developer,2014-07-01,2016-12-31,First full-time job as junior developer
```

## Notes

- Dates should be in YYYY-MM-DD format
- Empty end dates are treated as "ongoing" events (shown with a gold border)
- Categories are automatically sorted alphabetically
- The timeline automatically scales to fit all your data

## Browser Compatibility

Works in all modern browsers (Chrome, Firefox, Safari, Edge).

## Categories to add

- Country
- City
- Address
- Job
- Gf?
