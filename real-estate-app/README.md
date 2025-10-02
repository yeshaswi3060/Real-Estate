# Real Estate Login Application

A modern React application with a beautiful login interface for real estate management.

## Features

- 🏠 **Real Estate Branding**: Professional design with real estate theme
- 🔐 **Secure Login**: Authentication system with hardcoded credentials
- 📱 **Responsive Design**: Works perfectly on desktop and mobile devices
- ⚡ **Fast Performance**: Built with Vite for lightning-fast development
- 🎨 **Modern UI**: Beautiful gradient design with smooth animations

## Demo Credentials

- **Email**: `testing@gmail.com`
- **Password**: `testing`

## Getting Started

### Prerequisites

- Node.js (version 14 or higher)
- npm or yarn

### Installation

1. Clone or navigate to the project directory:
   ```bash
   cd real-estate-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to the URL shown in the terminal (usually `http://localhost:5173`)

## Usage

1. **Login Page**: Enter the demo credentials to access the dashboard
   - Email: `testing@gmail.com`
   - Password: `testing`

2. **Dashboard**: After successful login, you'll see a real estate dashboard with:
   - Property statistics
   - Client information
   - Revenue metrics
   - Recent activity feed

3. **Logout**: Click the logout button in the dashboard header to return to the login page

## Project Structure

```
src/
├── components/
│   ├── Login.jsx          # Login page component
│   ├── Login.css          # Login page styles
│   ├── Dashboard.jsx      # Dashboard component
│   └── Dashboard.css      # Dashboard styles
├── App.jsx                # Main application component
├── App.css                # App styles
├── index.css              # Global styles
└── main.jsx               # Application entry point
```

## Technologies Used

- **React 18**: Modern React with hooks
- **Vite**: Fast build tool and development server
- **CSS3**: Modern styling with gradients and animations
- **React Router DOM**: For navigation (ready for expansion)

## Customization

### Changing Login Credentials

To modify the login credentials, edit the `Login.jsx` file:

```javascript
// In src/components/Login.jsx, find this line:
if (email === 'testing@gmail.com' && password === 'testing') {
  // Change the email and password values as needed
}
```

### Styling

- **Login Page**: Modify `src/components/Login.css`
- **Dashboard**: Modify `src/components/Dashboard.css`
- **Global Styles**: Modify `src/index.css`

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Browser Support

This application supports all modern browsers including:
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

This project is open source and available under the MIT License.