# Universal C/C++ Simulator

A modern, interactive web-based C/C++ programming simulator designed for B.Com students and programming beginners.

## 🌟 Features

- **Interactive Code Editor** with Monaco Editor
- **Real-time C/C++ Compilation** using GCC
- **Business-focused Lessons** for B.Com students
- **Practice Challenges** with difficulty levels
- **Dark/Light Theme** toggle
- **Responsive Design** for all devices
- **Zoom Controls** for accessibility
- **Progress Tracking** and achievements
- **Interactive Input System** with validation

## 🚀 Quick Start

### Local Development

1. **Install Dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Start the Server:**
   ```bash
   npm start
   ```

3. **Access the Application:**
   - Main Simulator: http://localhost:5001
   - Arctic Website: http://localhost:5001/arctic-website.html

## 🌐 Public Hosting Options

### Option 1: Vercel (Recommended - Free)

1. **Install Vercel CLI:**
   ```bash
   npm install -g vercel
   ```

2. **Deploy:**
   ```bash
   vercel
   ```

3. **Follow the prompts** and your site will be live at `https://your-project.vercel.app`

### Option 2: Netlify

1. **Create a `netlify.toml` file:**
   ```toml
   [build]
     publish = "backend/public"
     command = "npm install"

   [[redirects]]
     from = "/api/*"
     to = "/.netlify/functions/server"
     status = 200
   ```

2. **Deploy via Netlify Dashboard** or CLI

### Option 3: Railway

1. **Connect your GitHub repository**
2. **Railway will auto-detect** the Node.js app
3. **Deploy automatically** on every push

### Option 4: Heroku

1. **Create a `Procfile`:**
   ```
   web: node backend/server.js
   ```

2. **Deploy:**
   ```bash
   heroku create your-app-name
   git push heroku main
   ```

### Option 5: DigitalOcean App Platform

1. **Connect your repository**
2. **Select Node.js** as the environment
3. **Set build command:** `npm install`
4. **Set run command:** `npm start`

## 📁 Project Structure

```
c-simulator/
├── backend/
│   ├── server.js          # Express server
│   ├── main.c             # C compiler integration
│   └── public/            # Static files
│       ├── index.html     # Main simulator
│       ├── arctic-website.html  # Arctic theme website
│       ├── style.css      # Main styles
│       ├── arctic-style.css     # Arctic theme styles
│       ├── script.js      # Main JavaScript
│       ├── arctic-script.js     # Arctic theme JavaScript
│       └── lessons/       # Lesson content
├── package.json
├── vercel.json           # Vercel configuration
└── README.md
```

## 🛠️ Technology Stack

- **Backend:** Node.js, Express.js
- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Code Editor:** Monaco Editor
- **Compiler:** GCC (GNU Compiler Collection)
- **Styling:** CSS Grid, Flexbox, CSS Variables
- **Animations:** CSS Transitions, JavaScript Animations

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the backend directory:

```env
PORT=5001
NODE_ENV=production
```

### CORS Settings

The server is configured to accept requests from any origin. For production, you may want to restrict this:

```javascript
app.use(cors({
  origin: ['https://yourdomain.com', 'https://www.yourdomain.com']
}));
```

## 📱 Mobile Support

- **Responsive Design** for all screen sizes
- **Touch-friendly** interface
- **Mobile-optimized** navigation
- **Progressive Web App** ready

## 🔒 Security Features

- **Input Validation** for all user inputs
- **Code Execution Timeout** (5 seconds)
- **Sandboxed Execution** environment
- **CORS Protection** for cross-origin requests

## 🎨 Themes

### Default Theme
- Modern dark/light theme toggle
- Professional color scheme
- High contrast for readability

### Arctic Blue & Silver Theme
- Beautiful gradient backgrounds
- Glass morphism effects
- Smooth animations and transitions

## 📊 Performance

- **Lazy Loading** for lesson content
- **Optimized Images** and assets
- **Minified CSS/JS** for production
- **CDN Ready** for global distribution

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For issues and questions:
- Create an issue on GitHub
- Check the documentation
- Review the code comments

## 🚀 Deployment Checklist

Before deploying publicly:

- [ ] Test all features locally
- [ ] Update CORS settings for production
- [ ] Set environment variables
- [ ] Configure domain (if using custom domain)
- [ ] Set up SSL certificate
- [ ] Test on multiple devices
- [ ] Check performance metrics
- [ ] Set up monitoring and logging

---

**Happy Coding! 🎉**
