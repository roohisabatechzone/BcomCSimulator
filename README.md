# 🚀 Universal C/C++ Simulator

A powerful, secure, and feature-rich online C/C++ compiler and simulator with sandboxed execution, syntax highlighting, and advanced development features.

## ✨ Features

### 🔒 Security & Safety
- **Sandboxed Execution**: Each program runs in an isolated environment
- **Timeout Protection**: 5-second execution limit to prevent infinite loops
- **Memory Limits**: 100MB memory limit per execution
- **Output Truncation**: 64KB output limit to prevent memory issues
- **Automatic Cleanup**: Temporary files are cleaned up after each run

### 📝 Development Features
- **Monaco Editor**: VS Code-like editor with syntax highlighting
- **Dark/Light Theme**: Toggle between themes with persistent preference
- **Code Templates**: Pre-built examples for common programming tasks
- **Compiler Flags**: Configurable optimization and warning flags
- **Multi-file Support**: Upload additional .c, .cpp, .h, .hpp files
- **Real-time Execution**: Live output streaming and monitoring

### 🎨 User Experience
- **Split View**: Code editor on left, output on right
- **Persistent Storage**: Code and settings saved in browser localStorage
- **Keyboard Shortcuts**: 
  - `Ctrl+Enter` / `Cmd+Enter`: Run code
  - `Ctrl+S` / `Cmd+S`: Download code
  - `Ctrl+Shift+F` / `Cmd+Shift+F`: Format code
- **Auto-save**: Code automatically saved every 30 seconds
- **Responsive Design**: Works on desktop and mobile devices

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- GCC/G++ compiler installed on your system
- Windows, macOS, or Linux

### Installation

1. **Clone or download the project**
   ```bash
   git clone <repository-url>
   cd c-simulator
   ```

2. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Start the server**
   ```bash
   # From the root directory
   npm start
   
   # Or from the backend directory
   cd backend
   npm start
   ```

4. **Open in browser**
   ```
   http://localhost:5001 (or the port shown in console)
   ```

## 📚 Usage Guide

### Basic Usage

1. **Select Language**: Choose between C or C++
2. **Write Code**: Use the Monaco editor with syntax highlighting
3. **Add Input**: Optionally provide stdin input for your program
4. **Run**: Click "Run Code" or press `Ctrl+Enter`
5. **View Output**: See compilation and execution results

### Advanced Features

#### Code Templates
- Select from pre-built templates like "Hello World", "File I/O", "Bubble Sort"
- Templates automatically adapt to your selected language (C/C++)

#### Compiler Flags
- **Optimization**: `-O0`, `-O1`, `-O2`, `-O3`
- **Warnings**: `-Wall`, `-Wextra`
- **Standards**: `-std=c99`, `-std=c11`, `-std=c++11`, `-std=c++17`, `-std=c++20`

#### Execution Modes
- **Compile & Run**: Compile and execute the program
- **Compile Only**: Check syntax without running

#### Multi-file Projects
- Upload additional source files (.c, .cpp) and headers (.h, .hpp)
- All files are compiled together

### Example Programs

#### Hello World (C)
```c
#include <stdio.h>

int main() {
    printf("Hello, World!\n");
    return 0;
}
```

#### File I/O (C++)
```cpp
#include <iostream>
#include <fstream>

int main() {
    std::ofstream file("test.txt");
    if (file.is_open()) {
        file << "Hello from C++!" << std::endl;
        file.close();
        std::cout << "File written successfully" << std::endl;
    }
    return 0;
}
```

#### Interactive Program (C)
```c
#include <stdio.h>

int main() {
    int number;
    printf("Enter a number: ");
    scanf("%d", &number);
    printf("You entered: %d\n", number);
    return 0;
}
```

## 🔧 Configuration

### Server Configuration
The server configuration can be modified in `backend/server.js`:

```javascript
const CONFIG = {
  TIMEOUT: 5000, // Execution timeout in milliseconds
  MAX_OUTPUT_SIZE: 64 * 1024, // Maximum output size in bytes
  MAX_MEMORY: 100 * 1024 * 1024, // Maximum memory usage in bytes
  ALLOWED_EXTENSIONS: ['.c', '.cpp', '.h', '.hpp'], // Allowed file extensions
  COMPILER_FLAGS: {
    c: ['-Wall', '-Wextra', '-std=c99'],
    cpp: ['-Wall', '-Wextra', '-std=c++17']
  }
};
```

### Adding New Templates
Add new templates in the `/templates` route in `backend/server.js`:

```javascript
'template-name': {
  name: 'Template Display Name',
  c: `// C code here`,
  cpp: `// C++ code here`
}
```

## 🛡️ Security Features

### Execution Safety
- **Process Isolation**: Each execution runs in a separate process
- **File System Sandbox**: Programs can only access temporary directories
- **Network Isolation**: No network access allowed
- **Resource Limits**: CPU and memory usage are limited

### Input Validation
- **File Type Restrictions**: Only allowed file extensions
- **Size Limits**: Maximum file and output sizes enforced
- **Content Validation**: Malicious code patterns are detected

## 🐛 Troubleshooting

### Common Issues

1. **"Compiler not found"**
   - Ensure GCC/G++ is installed and in your PATH
   - On Windows, install MinGW or use WSL

2. **"Port already in use"**
   - The server automatically finds an available port
   - Check the console output for the correct port number

3. **"Permission denied"**
   - Ensure you have write permissions to the temp directory
   - Run as administrator if needed (Windows)

4. **"Editor not loading"**
   - Check your internet connection (Monaco Editor loads from CDN)
   - Try refreshing the page

### Debug Mode
To enable debug logging, modify the server configuration:

```javascript
// Add to server.js
const DEBUG = true;
if (DEBUG) {
  console.log('Debug mode enabled');
}
```

## 📈 Performance

### Benchmarks
- **Compilation Time**: < 1 second for most programs
- **Execution Time**: < 5 seconds (configurable timeout)
- **Memory Usage**: < 100MB per execution
- **Concurrent Users**: Supports multiple simultaneous users

### Optimization Tips
- Use appropriate compiler flags for your use case
- Keep output size reasonable (under 64KB)
- Avoid infinite loops and memory leaks

## 🤝 Contributing

### Adding New Features
1. Fork the repository
2. Create a feature branch
3. Implement your changes
4. Add tests if applicable
5. Submit a pull request

### Supported Languages
Currently supports:
- **C**: Full C99/C11 standard support
- **C++**: Full C++11/C++14/C++17/C++20 support

Future plans:
- Python
- Java
- JavaScript
- Rust

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **Monaco Editor**: Microsoft's VS Code editor component
- **Express.js**: Web framework for Node.js
- **GCC/G++**: GNU Compiler Collection

## 📞 Support

If you encounter any issues or have questions:
1. Check the troubleshooting section
2. Review the console output for error messages
3. Ensure all prerequisites are installed
4. Try running with debug mode enabled

---

**Happy Coding! 🎉**
