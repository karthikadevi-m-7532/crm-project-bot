# Product Dashboard

A web-based product dashboard application for managing page sheets across multiple products.

## Features

- **Main Dashboard**: View all products (CRM, Desk, Bigin, Canvas) as interactive cards
- **Product Sheets**: Each product has 4 sheets:
  - **Live Pages**: Active pages with status and last updated info
  - **Redirected Pages**: URL redirects with original and target URLs
  - **Webform Pages**: Forms with submission counts
  - **LP Pages**: Landing pages with campaign and conversion data

## Tech Stack

- HTML5
- CSS3 (with modern features like Grid, Flexbox, CSS Variables)
- Vanilla JavaScript (ES6+)

## Project Structure

```
workdrive_sheet/
├── index.html          # Main dashboard page
├── product.html        # Product sheets page
├── css/
│   └── styles.css      # Stylesheet
├── js/
│   └── app.js          # Application logic
├── README.md           # This file
└── .github/
    └── copilot-instructions.md
```

## Running the Project

### Using MAMP

1. Ensure MAMP is running
2. Open http://localhost/workdrive_sheet/ in your browser

### Using VS Code Live Server

1. Install the "Live Server" extension
2. Right-click on `index.html` and select "Open with Live Server"

### Using Python

```bash
cd /Applications/MAMP/htdocs/workdrive_sheet
python -m http.server 8000
# Open http://localhost:8000
```

## Usage

1. **Dashboard View**: The main page shows 4 product cards
2. **Click a Product**: Navigate to the product's sheet page
3. **Switch Tabs**: Use the tab navigation to view different sheet types
4. **Return to Dashboard**: Click "← Back to Dashboard" to return

## Customization

### Adding New Products

Edit the `products` array in `js/app.js`:

```javascript
const products = [
    {
        id: 'new-product',
        name: 'New Product',
        icon: '🆕',
        description: 'Description here',
        color: '#hexcolor'
    }
];
```

### Adding Sheet Data

Add corresponding data in the `productSheets` object in `js/app.js`.

## Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge
