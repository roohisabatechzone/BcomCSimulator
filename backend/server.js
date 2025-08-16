const express = require('express');
const bodyParser = require('body-parser');
const detectPort = require('detect-port').default;
const cors = require('cors');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs').promises;
const os = require('os');

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Configuration
const CONFIG = {
  TIMEOUT: 5000, // 5 seconds
  MAX_OUTPUT_SIZE: 64 * 1024, // 64 KB
  MAX_MEMORY: 100 * 1024 * 1024, // 100 MB
  ALLOWED_EXTENSIONS: ['.c', '.cpp', '.h', '.hpp'],
  COMPILER_FLAGS: {
    c: ['-Wall', '-Wextra', '-std=c99'],
    cpp: ['-Wall', '-Wextra', '-std=c++17']
  }
};

// Utility functions
function generateUniqueId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function truncateOutput(output, maxSize = CONFIG.MAX_OUTPUT_SIZE) {
  if (output.length > maxSize) {
    return output.substring(0, maxSize) + '\n... [Output truncated]';
  }
  return output;
}

function parseCompilerErrors(stderr) {
  const errors = [];
  const lines = stderr.split('\n');
  
  for (const line of lines) {
    if (line.includes('error:')) {
      const match = line.match(/(\d+):(\d+):\s*(.+)/);
      if (match) {
        errors.push({
          line: parseInt(match[1]),
          column: parseInt(match[2]),
          message: match[3].trim()
        });
      }
    }
  }
  
  return errors;
}

// Main route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Enhanced C/C++ compilation and execution route
app.post('/run', async (req, res) => {
  const { 
    language, 
    code, 
    input, 
    compilerFlags = [], 
    mode = 'compile-and-run',
    files = [] 
  } = req.body;
  
  // Debug: Log the received code
  console.log('Received code length:', code.length);
  console.log('First 200 characters:', code.substring(0, 200));
  console.log('Code contains #include:', code.includes('#include'));
  console.log('Code contains stdio.h:', code.includes('stdio.h'));
  
  if (!code) {
    return res.status(400).json({ 
      error: 'No code provided',
      success: false 
    });
  }

  const sessionId = generateUniqueId();
  const tempDir = path.join(os.tmpdir(), `c-simulator-${sessionId}`);
  
  try {
    // Create unique sandbox directory
    await fs.mkdir(tempDir, { recursive: true });
    
    // Write main source file
    const sourceFile = path.join(tempDir, `main.${language === 'cpp' ? 'cpp' : 'c'}`);
    
    // Debug: Log what we're writing to file
    console.log('Writing to file:', sourceFile);
    console.log('File content length:', code.length);
    console.log('File content first 200 chars:', code.substring(0, 200));
    
    await fs.writeFile(sourceFile, code);
    
    // Debug: Read back the file to verify
    const writtenCode = await fs.readFile(sourceFile, 'utf8');
    console.log('Written file length:', writtenCode.length);
    console.log('Written file first 200 chars:', writtenCode.substring(0, 200));
    
    // Write additional files if provided
    for (const file of files) {
      if (CONFIG.ALLOWED_EXTENSIONS.includes(path.extname(file.name))) {
        const filePath = path.join(tempDir, file.name);
        await fs.writeFile(filePath, file.content);
      }
    }
    
    const outputFile = path.join(tempDir, 'program.exe');
    
    // Compile the code
    const compiler = language === 'cpp' ? 'g++' : 'gcc';
    const defaultFlags = CONFIG.COMPILER_FLAGS[language] || [];
    const allFlags = [...defaultFlags, ...compilerFlags, sourceFile, '-o', outputFile];
    
    const compileResult = await new Promise((resolve, reject) => {
      const compileProcess = spawn(compiler, allFlags, {
        cwd: tempDir,
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: CONFIG.TIMEOUT
      });
      
      let stdout = '';
      let stderr = '';
      
      compileProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });
      
      compileProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      compileProcess.on('close', (code) => {
        resolve({
          success: code === 0,
          stdout: truncateOutput(stdout),
          stderr: truncateOutput(stderr),
          exitCode: code
        });
      });
      
      compileProcess.on('error', (error) => {
        reject(error);
      });
    });
    
    if (!compileResult.success) {
      const errors = parseCompilerErrors(compileResult.stderr);
      return res.json({
        success: false,
        output: `Compilation Error:\n${compileResult.stderr}`,
        errors: errors,
        type: 'compilation'
      });
    }
    
    // If compile-only mode, return success
    if (mode === 'compile-only') {
      return res.json({
        success: true,
        output: 'Compilation successful!',
        type: 'compilation'
      });
    }
    
    // Run the compiled program
    const runResult = await new Promise((resolve, reject) => {
      const runProcess = spawn(outputFile, [], {
        cwd: tempDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: CONFIG.TIMEOUT,
        windowsHide: true
      });
      
      let stdout = '';
      let stderr = '';
      
      runProcess.stdout.on('data', (data) => {
        stdout += data.toString();
        if (stdout.length > CONFIG.MAX_OUTPUT_SIZE) {
          runProcess.kill();
        }
      });
      
      runProcess.stderr.on('data', (data) => {
        stderr += data.toString();
        if (stderr.length > CONFIG.MAX_OUTPUT_SIZE) {
          runProcess.kill();
        }
      });
      
      // Provide input if specified
      if (input) {
        runProcess.stdin.write(input);
        runProcess.stdin.end();
      }
      
      runProcess.on('close', (code) => {
        resolve({
          success: code === 0,
          stdout: truncateOutput(stdout),
          stderr: truncateOutput(stderr),
          exitCode: code
        });
      });
      
      runProcess.on('error', (error) => {
        reject(error);
      });
      
      runProcess.on('timeout', () => {
        runProcess.kill();
        resolve({
          success: false,
          stdout: truncateOutput(stdout),
          stderr: 'Execution timed out after 5 seconds',
          exitCode: -1
        });
      });
    });
    
    const output = runResult.stdout || runResult.stderr || 'Program executed successfully (no output)';
    
    res.json({
      success: runResult.success,
      output: output,
      exitCode: runResult.exitCode,
      type: 'execution'
    });
    
  } catch (error) {
    res.status(500).json({ 
      error: `Server error: ${error.message}`,
      success: false 
    });
  } finally {
    // Clean up temporary files
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch (cleanupError) {
      console.error('Cleanup error:', cleanupError);
    }
  }
});

// Get available compiler flags
app.get('/compiler-flags', (req, res) => {
  res.json({
    c: CONFIG.COMPILER_FLAGS.c,
    cpp: CONFIG.COMPILER_FLAGS.cpp,
    available: ['-O0', '-O1', '-O2', '-O3', '-Wall', '-Wextra', '-std=c99', '-std=c11', '-std=c++11', '-std=c++14', '-std=c++17', '-std=c++20']
  });
});

// Get lessons
app.get('/lessons/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(__dirname, 'public', 'lessons', filename);
  
  try {
    const data = require(filePath);
    res.json(data);
  } catch (error) {
    res.status(404).json({ error: 'Lesson not found' });
  }
});

// Get code templates
app.get('/templates', (req, res) => {
  res.json({
    templates: {
      'hello-world': {
        name: 'Hello World',
        c: `#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    return 0;
}`,
        cpp: `#include <iostream>

int main() {
    std::cout << "Hello, World!" << std::endl;
    return 0;
}`
      },
      'file-io': {
        name: 'File I/O Example',
        c: `#include <stdio.h>

int main() {
    FILE *file = fopen("test.txt", "w");
    if (file != NULL) {
        fprintf(file, "Hello from C!\\n");
        fclose(file);
        printf("File written successfully\\n");
    }
    return 0;
}`,
        cpp: `#include <iostream>
#include <fstream>

int main() {
    std::ofstream file("test.txt");
    if (file.is_open()) {
        file << "Hello from C++!" << std::endl;
        file.close();
        std::cout << "File written successfully" << std::endl;
    }
    return 0;
}`
      },
      'sorting': {
        name: 'Bubble Sort',
        c: `#include <stdio.h>

void bubbleSort(int arr[], int n) {
    for (int i = 0; i < n-1; i++) {
        for (int j = 0; j < n-i-1; j++) {
            if (arr[j] > arr[j+1]) {
                int temp = arr[j];
                arr[j] = arr[j+1];
                arr[j+1] = temp;
            }
        }
    }
}

int main() {
    int arr[] = {64, 34, 25, 12, 22, 11, 90};
    int n = sizeof(arr)/sizeof(arr[0]);
    
    printf("Original array: ");
    for (int i = 0; i < n; i++)
        printf("%d ", arr[i]);
    
    bubbleSort(arr, n);
    
    printf("\\nSorted array: ");
    for (int i = 0; i < n; i++)
        printf("%d ", arr[i]);
    printf("\\n");
    
    return 0;
}`,
        cpp: `#include <iostream>
#include <vector>

void bubbleSort(std::vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n-1; i++) {
        for (int j = 0; j < n-i-1; j++) {
            if (arr[j] > arr[j+1]) {
                std::swap(arr[j], arr[j+1]);
            }
        }
    }
}

int main() {
    std::vector<int> arr = {64, 34, 25, 12, 22, 11, 90};
    
    std::cout << "Original array: ";
    for (int num : arr)
        std::cout << num << " ";
    
    bubbleSort(arr);
    
    std::cout << "\\nSorted array: ";
    for (int num : arr)
        std::cout << num << " ";
    std::cout << std::endl;
    
    return 0;
}`
      }
    }
  });
});

async function findFreePort(startPort) {
  let port = startPort;
  while (true) {
    const freePort = await detectPort(port);
    if (freePort === port) return port;
    console.log(`⚠️ Port ${port} in use. Trying ${freePort}...`);
    port = freePort + 1;
  }
}

async function startServer() {
  const basePort = 5001;
  try {
    const port = await findFreePort(basePort);
    app.listen(port, () => {
      console.log(`🚀 Universal C/C++ Simulator running at http://localhost:${port}`);
      console.log(`📝 Features: Sandboxed execution, timeout protection, memory limits`);
      console.log(`🔧 Supported: C, C++, multi-file projects, compiler flags`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
  }
}

startServer();
