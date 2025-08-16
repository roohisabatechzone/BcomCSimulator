// Global variables
let editor;
let currentTheme = 'light';
let templates = {};
let compilerFlags = {};
let selectedFlags = new Set();
let currentLesson = null;
let currentLessonData = null;

// Track current lesson/challenge
let currentLessonIndex = -1;
let currentChallengeIndex = -1;

// Initialize the application
document.addEventListener('DOMContentLoaded', async function() {
    await initializeMonacoEditor();
    await loadTemplates();
    await loadCompilerFlags();
    setupEventListeners();
    loadFromLocalStorage();
    initializeZoom(); // Initialize zoom functionality
});

// Initialize Monaco Editor
async function initializeMonacoEditor() {
    return new Promise((resolve) => {
        require.config({ paths: { vs: 'https://unpkg.com/monaco-editor@0.45.0/min/vs' } });
        require(['vs/editor/editor.main'], function() {
            editor = monaco.editor.create(document.getElementById('editor-container'), {
                value: getDefaultCode(),
                language: 'c',
                theme: currentTheme === 'dark' ? 'vs-dark' : 'vs',
                automaticLayout: true,
                fontSize: 14,
                lineNumbers: 'on',
                roundedSelection: false,
                scrollBeyondLastLine: false,
                readOnly: false,
                cursorStyle: 'line',
                minimap: { enabled: true },
                scrollbar: {
                    vertical: 'visible',
                    horizontal: 'visible'
                },
                wordWrap: 'on',
                folding: true,
                showFoldingControls: 'always',
                matchBrackets: 'always',
                autoClosingBrackets: 'always',
                autoClosingQuotes: 'always',
                suggestOnTriggerCharacters: true,
                acceptSuggestionOnEnter: 'on',
                tabCompletion: 'on',
                wordBasedSuggestions: true,
                parameterHints: { enabled: true },
                hover: { enabled: true },
                contextmenu: true,
                quickSuggestions: true,
                suggest: {
                    showKeywords: true,
                    showSnippets: true,
                    showClasses: true,
                    showFunctions: true,
                    showVariables: true
                }
            });
            resolve();
        });
    });
}

// Get default code based on language
function getDefaultCode() {
    const language = document.getElementById('language').value;
    return language === 'cpp' ? 
        `#include <iostream>

int main() {
    std::cout << "Hello, World!" << std::endl;
    return 0;
}` : 
        `#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    return 0;
}`;
}

// Load templates from server
async function loadTemplates() {
    try {
        const response = await fetch('/templates');
        const data = await response.json();
        templates = data.templates;
        
        const templateSelect = document.getElementById('template');
        templateSelect.innerHTML = '<option value="">Choose template...</option>';
        
        Object.keys(templates).forEach(key => {
            const option = document.createElement('option');
            option.value = key;
            option.textContent = templates[key].name;
            templateSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Failed to load templates:', error);
    }
}

// Load compiler flags from server
async function loadCompilerFlags() {
    try {
        const response = await fetch('/compiler-flags');
        const data = await response.json();
        compilerFlags = data;
        
        renderCompilerFlags();
    } catch (error) {
        console.error('Failed to load compiler flags:', error);
    }
}

// Render compiler flags checkboxes
function renderCompilerFlags() {
    const container = document.getElementById('flags-container');
    container.innerHTML = '';
    
    const language = document.getElementById('language').value;
    const defaultFlags = compilerFlags[language] || [];
    const availableFlags = compilerFlags.available || [];
    
    // Add default flags
    defaultFlags.forEach(flag => {
        addFlagCheckbox(flag, true);
    });
    
    // Add available flags
    availableFlags.forEach(flag => {
        if (!defaultFlags.includes(flag)) {
            addFlagCheckbox(flag, false);
        }
    });
}

// Add a flag checkbox
function addFlagCheckbox(flag, checked) {
    const container = document.getElementById('flags-container');
    const checkbox = document.createElement('div');
    checkbox.className = 'flag-checkbox';
    
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = `flag-${flag}`;
    input.checked = checked;
    input.addEventListener('change', (e) => {
        if (e.target.checked) {
            selectedFlags.add(flag);
        } else {
            selectedFlags.delete(flag);
        }
    });
    
    const label = document.createElement('label');
    label.htmlFor = `flag-${flag}`;
    label.textContent = flag;
    
    checkbox.appendChild(input);
    checkbox.appendChild(label);
    container.appendChild(checkbox);
    
    if (checked) {
        selectedFlags.add(flag);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Language change
    document.getElementById('language').addEventListener('change', onLanguageChange);
    
    // Template change
    document.getElementById('template').addEventListener('change', loadTemplate);
    
    // Save to localStorage on editor change
    editor.onDidChangeModelContent(() => {
        saveToLocalStorage();
    });
}

// Load lesson
async function loadLesson() {
    const lessonType = document.getElementById('lesson').value;
    if (!lessonType) return;
    
    try {
        const response = await fetch(`/lessons/${lessonType}.json?v=${Date.now()}`);
        const data = await response.json();
        currentLessonData = data;
        
        if (data.lessons) {
            displayLessonList(data);
        } else if (data.challenges) {
            displayChallengeList(data);
        }
    } catch (error) {
        console.error('Error loading lesson:', error);
        showOutput('Error loading lesson data. Please try again.');
    }
}

// Display lesson list
function displayLessonList(data) {
    const outputContainer = document.getElementById('output');
    let html = '<div class="lesson-list">';
    html += '<h3>📚 C Beginner Course</h3>';
    html += '<p>Complete these lessons to learn C programming with business examples:</p>';
    
    data.lessons.forEach((lesson, index) => {
        html += `<div class="lesson-item" onclick="loadSpecificLesson(${index})">`;
        html += `<h4>${index + 1}. ${lesson.title}</h4>`;
        html += `<p>${lesson.explanation}</p>`;
        html += `<div class="lesson-meta">`;
        html += `<span class="badge">${lesson.estimated_minutes} min</span>`;
        lesson.badges.forEach(badge => {
            html += `<span class="badge">${badge}</span>`;
        });
        html += `</div>`;
        html += `</div>`;
    });
    
    html += '</div>';
    outputContainer.innerHTML = html;
}

// Display challenge list
function displayChallengeList(data) {
    const outputContainer = document.getElementById('output');
    let html = '<div class="challenge-list">';
    html += '<h3>🎯 Practice Challenges</h3>';
    html += '<p>Test your skills with these business-focused challenges:</p>';
    
    data.challenges.forEach((challenge, index) => {
        html += `<div class="challenge-item" onclick="loadSpecificChallenge(${index})">`;
        html += `<h4>${challenge.title}</h4>`;
        html += `<p>${challenge.story}</p>`;
        html += `<div class="challenge-meta">`;
        html += `<span class="badge ${challenge.difficulty}">${challenge.difficulty}</span>`;
        html += `<span class="badge">${challenge.topic}</span>`;
        html += `</div>`;
        html += `</div>`;
    });
    
    html += '</div>';
    outputContainer.innerHTML = html;
}

// Load specific lesson
function loadSpecificLesson(lessonIndex) {
    if (!currentLessonData || !currentLessonData.lessons[lessonIndex]) return;
    
    // Track current lesson index
    currentLessonIndex = lessonIndex;
    currentChallengeIndex = -1; // Reset challenge index
    
    const lesson = currentLessonData.lessons[lessonIndex];
    
    // Set language to C
    document.getElementById('language').value = 'c';
    onLanguageChange();
    
    // Load starter code
    console.log('Loading starter code:', lesson.starter_code);
    editor.setValue(lesson.starter_code);
    
    // Debug: Check what's actually in the editor after setting
    setTimeout(() => {
        const editorValue = editor.getValue();
        console.log('Editor value after setting:', editorValue);
        console.log('Editor value contains #include <stdio.h>:', editorValue.includes('#include <stdio.h>'));
        console.log('Editor value contains stdio.h:', editorValue.includes('stdio.h'));
    }, 100);
    
    // Display lesson content with sidebar navigation
    const outputContainer = document.getElementById('output');
    let html = '<div class="lesson-content-with-sidebar">';
    
    // Add sidebar with all lessons
    html += '<div class="lesson-sidebar">';
    html += '<div class="sidebar-header">';
    html += '<h4>📚 C Beginner Course</h4>';
    html += '<button class="back-btn" onclick="goBackToLessonList()">← Back to Courses</button>';
    html += '</div>';
    html += '<div class="lesson-list-sidebar">';
    currentLessonData.lessons.forEach((lessonItem, index) => {
        const isActive = index === lessonIndex;
        html += `<div class="lesson-item-sidebar ${isActive ? 'active' : ''}" onclick="loadSpecificLesson(${index})">`;
        html += `<span class="lesson-number">${index + 1}</span>`;
        html += `<div class="lesson-info">`;
        html += `<h5>${lessonItem.title}</h5>`;
        html += `<p>${lessonItem.explanation.substring(0, 60)}...</p>`;
        html += `</div>`;
        html += `</div>`;
    });
    html += '</div>';
    html += '</div>';
    
    // Main content area
    html += '<div class="lesson-main-content">';
    html += `<h3>${lesson.title}</h3>`;
    html += `<p><strong>Goals:</strong> ${lesson.goals.join(', ')}</p>`;
    html += `<p><strong>Concepts:</strong> ${lesson.concepts.join(', ')}</p>`;
    html += `<div class="explanation">${lesson.explanation}</div>`;
    
    html += '<div class="bcom-example">';
    html += `<h4>💼 Business Example</h4>`;
    html += `<p>${lesson.bcom_example.story}</p>`;
    html += `<pre><code>${lesson.bcom_example.code}</code></pre>`;
    html += `<p><strong>Expected Output:</strong></p>`;
    html += `<pre>${lesson.bcom_example.expected_output}</pre>`;
    html += '</div>';
    
    html += '<div class="micro-exercise">';
    html += `<h4>✏️ Your Task</h4>`;
    html += `<p>${lesson.micro_exercise}</p>`;
    html += '</div>';
    
    html += '<div class="hints">';
    html += `<h4>💡 Hints</h4>`;
    html += '<ul>';
    lesson.hints.forEach(hint => {
        html += `<li>${hint}</li>`;
    });
    html += '</ul>';
    html += '</div>';
    
    // Add navigation buttons
    html += '<div class="lesson-navigation-buttons">';
    if (lessonIndex > 0) {
        html += `<button class="nav-btn prev-btn" onclick="loadSpecificLesson(${lessonIndex - 1})">← Previous Lesson</button>`;
    }
    if (lessonIndex < currentLessonData.lessons.length - 1) {
        html += `<button class="nav-btn next-btn" onclick="loadSpecificLesson(${lessonIndex + 1})">Next Lesson →</button>`;
    }
    html += '</div>';
    
    html += '</div>'; // Close lesson-main-content
    html += '</div>'; // Close lesson-content-with-sidebar
    outputContainer.innerHTML = html;
}

// Load specific challenge
function loadSpecificChallenge(challengeIndex) {
    if (!currentLessonData || !currentLessonData.challenges[challengeIndex]) return;
    
    // Track current challenge index
    currentChallengeIndex = challengeIndex;
    currentLessonIndex = -1; // Reset lesson index
    
    const challenge = currentLessonData.challenges[challengeIndex];
    
    // Set language to C
    document.getElementById('language').value = 'c';
    onLanguageChange();
    
    // Load starter code
    editor.setValue(challenge.starter_code);
    
    // Display challenge content with sidebar navigation
    const outputContainer = document.getElementById('output');
    let html = '<div class="lesson-content-with-sidebar">';
    
    // Add sidebar with all challenges
    html += '<div class="lesson-sidebar">';
    html += '<div class="sidebar-header">';
    html += '<h4>🎯 Practice Challenges</h4>';
    html += '<button class="back-btn" onclick="goBackToChallengeList()">← Back to Courses</button>';
    html += '</div>';
    html += '<div class="lesson-list-sidebar">';
    currentLessonData.challenges.forEach((challengeItem, index) => {
        const isActive = index === challengeIndex;
        html += `<div class="lesson-item-sidebar ${isActive ? 'active' : ''}" onclick="loadSpecificChallenge(${index})">`;
        html += `<span class="lesson-number">${index + 1}</span>`;
        html += `<div class="lesson-info">`;
        html += `<h5>${challengeItem.title}</h5>`;
        html += `<p>${challengeItem.story.substring(0, 60)}...</p>`;
        html += `<span class="difficulty-badge ${challengeItem.difficulty}">${challengeItem.difficulty}</span>`;
        html += `</div>`;
        html += `</div>`;
    });
    html += '</div>';
    html += '</div>';
    
    // Main content area
    html += '<div class="lesson-main-content">';
    html += `<h3>${challenge.title}</h3>`;
    html += `<p>${challenge.story}</p>`;
    
    html += '<div class="specifications">';
    html += `<h4>📋 Requirements</h4>`;
    html += '<ul>';
    challenge.spec.forEach(spec => {
        html += `<li>${spec}</li>`;
    });
    html += '</ul>';
    html += '</div>';
    
    html += '<div class="hints">';
    html += `<h4>💡 Hints</h4>`;
    html += '<ul>';
    challenge.hints.forEach(hint => {
        html += `<li>${hint}</li>`;
    });
    html += '</ul>';
    html += '</div>';
    
    // Add navigation buttons
    html += '<div class="lesson-navigation-buttons">';
    if (challengeIndex > 0) {
        html += `<button class="nav-btn prev-btn" onclick="loadSpecificChallenge(${challengeIndex - 1})">← Previous Challenge</button>`;
    }
    if (challengeIndex < currentLessonData.challenges.length - 1) {
        html += `<button class="nav-btn next-btn" onclick="loadSpecificChallenge(${challengeIndex + 1})">Next Challenge →</button>`;
    }
    html += '</div>';
    
    html += '</div>'; // Close lesson-main-content
    html += '</div>'; // Close lesson-content-with-sidebar
    outputContainer.innerHTML = html;
}

// Clear lesson
function clearLesson() {
    currentLesson = null;
    currentLessonData = null;
    clearOutput();
}

// Handle language change
function onLanguageChange() {
    const language = document.getElementById('language').value;
    const languageId = language === 'cpp' ? 'cpp' : 'c';
    
    // Update editor language
    monaco.editor.setModelLanguage(editor.getModel(), languageId);
    
    // Update compiler flags
    renderCompilerFlags();
    
    // Update default code if editor is empty or contains default code
    const currentValue = editor.getValue();
    const defaultCode = getDefaultCode();
    
    if (currentValue.trim() === '' || 
        currentValue.includes('Hello, World!') && 
        (currentValue.includes('#include <stdio.h>') || currentValue.includes('#include <iostream>'))) {
        editor.setValue(defaultCode);
    }
    
    saveToLocalStorage();
}

// Load template
function loadTemplate() {
    const templateKey = document.getElementById('template').value;
    if (!templateKey || !templates[templateKey]) return;
    
    const language = document.getElementById('language').value;
    const template = templates[templateKey];
    const code = template[language] || template.c || template.cpp;
    
    if (code) {
        editor.setValue(code);
        saveToLocalStorage();
    }
}

// Run code
async function runCode() {
    let code = editor.getValue();
    const language = document.getElementById('language').value;
    const input = document.getElementById('input').value;
    const mode = document.getElementById('mode').value;
    
    // Fix common issues with the code
    code = fixCommonCodeIssues(code, language);
    
    console.log('Running code:', code);
    console.log('Code length:', code.length);
    console.log('First 100 characters:', code.substring(0, 100));
    
    if (!code.trim()) {
        showOutput('Please enter some code to run.', 'warning');
        return;
    }

    // Show loading state
    const runBtn = document.getElementById('run-btn');
    const originalText = runBtn.innerHTML;
    runBtn.innerHTML = '<span class="loading"></span> Running...';
    runBtn.disabled = true;
    
    try {
        const response = await fetch('/run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                language,
                code,
                input,
                mode,
                compilerFlags: Array.from(selectedFlags)
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showOutput(data.output, 'success');
        } else {
            showOutput(data.output, 'error');
        }
        
        // Show execution info
        if (data.type === 'execution' && data.exitCode !== undefined) {
            const exitInfo = `\n\nExit Code: ${data.exitCode}`;
            appendToOutput(exitInfo, 'info');
        }
        
    } catch (error) {
        showOutput(`Error: ${error.message}`, 'error');
    } finally {
        // Restore button state
        runBtn.innerHTML = originalText;
        runBtn.disabled = false;
    }
}

// Fix common code issues
function fixCommonCodeIssues(code, language) {
    console.log('=== FIXING CODE ISSUES ===');
    console.log('Original code:', code);
    console.log('Language:', language);
    console.log('Contains printf:', code.includes('printf'));
    console.log('Contains scanf:', code.includes('scanf'));
    console.log('Contains #include <stdio.h>:', code.includes('#include <stdio.h>'));
    console.log('Contains #include<stdio.h>:', code.includes('#include<stdio.h>'));
    console.log('Contains incomplete #include:', code.includes('#include') && !code.includes('#include <') && !code.includes('#include "'));
    
    // Fix incomplete #include statements
    if (language === 'c') {
        // Check for incomplete #include (missing header file)
        if (code.includes('#include') && !code.includes('#include <') && !code.includes('#include "') && !code.includes('#include<stdio.h>') && !code.includes('#include "stdio.h"')) {
            console.log('Found incomplete #include, adding stdio.h');
            code = code.replace(/#include\s*$/gm, '#include <stdio.h>');
            console.log('Code after fixing incomplete #include:', code);
        }
        
        // Add stdio.h include if missing and printf/scanf are used
        if (!code.includes('#include <stdio.h>') && !code.includes('#include<stdio.h>') && !code.includes('#include "stdio.h"')) {
            if (code.includes('printf') || code.includes('scanf')) {
                console.log('Adding #include <stdio.h> to C code');
                code = '#include <stdio.h>\n\n' + code;
                console.log('Code after adding include:', code);
            }
        }
    } else if (language === 'cpp') {
        // Check for incomplete #include in C++
        if (code.includes('#include') && !code.includes('#include <') && !code.includes('#include "') && !code.includes('#include<iostream>') && !code.includes('#include "iostream"')) {
            console.log('Found incomplete #include, adding iostream');
            code = code.replace(/#include\s*$/gm, '#include <iostream>');
            console.log('Code after fixing incomplete #include:', code);
        }
        
        if (!code.includes('#include <iostream>') && !code.includes('#include<iostream>') && !code.includes('#include "iostream"')) {
            if (code.includes('cout') || code.includes('cin')) {
                console.log('Adding #include <iostream> to C++ code');
                code = '#include <iostream>\n\n' + code;
                console.log('Code after adding include:', code);
            }
        }
    }
    
    // Fix common formatting issues
    code = code.replace(/\r\n/g, '\n'); // Normalize line endings
    code = code.replace(/\r/g, '\n');   // Convert old Mac line endings
    
    console.log('Final fixed code:', code);
    console.log('=== END FIXING CODE ISSUES ===');
    
    return code;
}

// Show output in the output panel
function showOutput(content, isError = false) {
    const outputContainer = document.getElementById('output');
    
    // Check if we're currently in a lesson or challenge
    const isInLesson = currentLessonData && (currentLessonData.lessons || currentLessonData.challenges);
    
    let html = '';
    
    if (isInLesson) {
        // Create a split view: lesson content on left, output on right
        html += '<div class="output-with-lesson">';
        
        // Left side: Lesson content
        html += '<div class="lesson-reference">';
        html += '<div class="reference-header">';
        html += '<h4>📚 Lesson Reference</h4>';
        html += '<button class="back-to-lesson-btn" onclick="backToCurrentLesson()">← Full Lesson</button>';
        html += '</div>';
        
        // Show relevant lesson content
        if (currentLessonData.lessons && currentLessonIndex >= 0) {
            const lesson = currentLessonData.lessons[currentLessonIndex];
            html += '<div class="reference-content">';
            html += `<h5>${lesson.title}</h5>`;
            html += `<div class="reference-section">`;
            html += `<h6>💼 Business Example</h6>`;
            html += `<p>${lesson.bcom_example.story}</p>`;
            html += `<pre><code>${lesson.bcom_example.code}</code></pre>`;
            html += `<p><strong>Expected Output:</strong></p>`;
            html += `<pre>${lesson.bcom_example.expected_output}</pre>`;
            html += `</div>`;
            
            html += `<div class="reference-section">`;
            html += `<h6>✏️ Your Task</h6>`;
            html += `<p>${lesson.micro_exercise}</p>`;
            html += `</div>`;
            
            html += `<div class="reference-section">`;
            html += `<h6>💡 Hints</h6>`;
            html += '<ul>';
            lesson.hints.forEach(hint => {
                html += `<li>${hint}</li>`;
            });
            html += '</ul>';
            html += `</div>`;
            html += '</div>';
        } else if (currentLessonData.challenges && currentChallengeIndex >= 0) {
            const challenge = currentLessonData.challenges[currentChallengeIndex];
            html += '<div class="reference-content">';
            html += `<h5>${challenge.title}</h5>`;
            html += `<p>${challenge.story}</p>`;
            
            html += `<div class="reference-section">`;
            html += `<h6>📋 Requirements</h6>`;
            html += '<ul>';
            challenge.spec.forEach(spec => {
                html += `<li>${spec}</li>`;
            });
            html += '</ul>';
            html += `</div>`;
            
            html += `<div class="reference-section">`;
            html += `<h6>💡 Hints</h6>`;
            html += '<ul>';
            challenge.hints.forEach(hint => {
                html += `<li>${hint}</li>`;
            });
            html += '</ul>';
            html += `</div>`;
            html += '</div>';
        }
        
        html += '</div>'; // Close lesson-reference
        
        // Right side: Program output
        html += '<div class="program-output">';
        html += '<div class="output-header">';
        html += '<h4>🖥️ Program Output</h4>';
        html += '<button class="clear-btn" onclick="clearOutput()">Clear</button>';
        html += '</div>';
        
        if (isError) {
            html += `<div class="error-output">${content}</div>`;
        } else {
            html += `<div class="success-output">${content}</div>`;
        }
        
        html += '</div>'; // Close program-output
        html += '</div>'; // Close output-with-lesson
        
    } else {
        // Regular output display (not in a lesson)
        html += '<div class="output-header">';
        html += '<div class="output-controls">';
        html += '<button class="clear-btn" onclick="clearOutput()">Clear</button>';
        html += '</div>';
        html += '</div>';
        
        if (isError) {
            html += `<div class="error-output">${content}</div>`;
        } else {
            html += `<div class="success-output">${content}</div>`;
        }
    }
    
    outputContainer.innerHTML = html;
}

// Append to output
function appendToOutput(content, type = 'info') {
    const outputContainer = document.getElementById('output');
    const pre = document.createElement('pre');
    pre.className = type;
    pre.textContent = content;
    
    outputContainer.appendChild(pre);
    outputContainer.scrollTop = outputContainer.scrollHeight;
}

// Clear code
function clearCode() {
    if (confirm('Are you sure you want to clear the code?')) {
        editor.setValue(getDefaultCode());
        saveToLocalStorage();
    }
}

// Clear output
function clearOutput() {
    const outputContainer = document.getElementById('output');
    outputContainer.innerHTML = `
        <div class="welcome-message">
            <h4>Welcome to Universal C/C++ Simulator!</h4>
            <p>✨ Features:</p>
            <ul>
                <li>🔒 Sandboxed execution with timeout protection</li>
                <li>📝 Syntax highlighting with Monaco Editor</li>
                <li>🎨 Dark/Light theme toggle</li>
                <li>📚 Code templates and examples</li>
                <li>⚙️ Configurable compiler flags</li>
                <li>📁 Multi-file project support</li>
                <li>⏱️ Real-time execution monitoring</li>
            </ul>
            <p>Select a template or start coding!</p>
        </div>
    `;
}

// Format code
function formatCode() {
    editor.getAction('editor.action.formatDocument').run();
}

// Toggle theme
function toggleTheme() {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
    
    // Update Monaco editor theme only if Monaco is loaded
    if (typeof monaco !== 'undefined' && monaco.editor) {
        const monacoTheme = currentTheme === 'dark' ? 'vs-dark' : 'vs';
        monaco.editor.setTheme(monacoTheme);
    }
    
    // Update theme toggle button
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
        themeBtn.innerHTML = currentTheme === 'light' ? '🌙' : '☀️';
    }
    
    // Save theme preference
    localStorage.setItem('theme', currentTheme);
}

// Download code
function downloadCode() {
    const code = editor.getValue();
    const language = document.getElementById('language').value;
    const extension = language === 'cpp' ? 'cpp' : 'c';
    const filename = `code.${extension}`;
    
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Save to localStorage
function saveToLocalStorage() {
    const data = {
        code: editor.getValue(),
        language: document.getElementById('language').value,
        input: document.getElementById('input').value,
        theme: currentTheme
    };
    localStorage.setItem('c-simulator-data', JSON.stringify(data));
}

// Load from localStorage
function loadFromLocalStorage() {
    try {
        const data = JSON.parse(localStorage.getItem('c-simulator-data'));
        if (data) {
            if (data.code) {
                editor.setValue(data.code);
            }
            if (data.language) {
                document.getElementById('language').value = data.language;
                onLanguageChange();
            }
            if (data.input) {
                document.getElementById('input').value = data.input;
            }
            if (data.theme && data.theme !== currentTheme) {
                toggleTheme();
            }
        }
    } catch (error) {
        console.error('Failed to load from localStorage:', error);
    }
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl+Enter or Cmd+Enter to run code
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runCode();
    }
    
    // Ctrl+S or Cmd+S to save/download
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        downloadCode();
    }
    
    // Ctrl+Shift+F or Cmd+Shift+F to format
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'F') {
        e.preventDefault();
        formatCode();
    }
});

// Auto-save every 30 seconds
setInterval(saveToLocalStorage, 30000);

// Initialize theme from localStorage - only after DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme && savedTheme !== currentTheme) {
        currentTheme = savedTheme;
        document.documentElement.setAttribute('data-theme', currentTheme);
        
        // Update theme toggle button if it exists
        const themeBtn = document.getElementById('theme-toggle');
        if (themeBtn) {
            themeBtn.innerHTML = currentTheme === 'light' ? '🌙' : '☀️';
        }
    }
});

// Test function to check if editor is working correctly
function testEditor() {
    const testCode = `#include <stdio.h>

int main() {
    printf("Hello World!\\n");
    return 0;
}`;
    
    console.log('Setting test code:', testCode);
    editor.setValue(testCode);
    console.log('Editor value after setting:', editor.getValue());
}

// Test function specifically for the lesson code
function testLessonCode() {
    const lessonCode = `#include <stdio.h>

int main() {
    // TODO: Add your company name here
    printf("Hello World!\\n");
    return 0;
}`;
    
    console.log('Setting lesson code:', lessonCode);
    editor.setValue(lessonCode);
    
    setTimeout(() => {
        const editorValue = editor.getValue();
        console.log('Editor value after setting lesson code:', editorValue);
        console.log('Contains #include <stdio.h>:', editorValue.includes('#include <stdio.h>'));
        console.log('Contains stdio.h:', editorValue.includes('stdio.h'));
    }, 100);
}

// Add test button to window for debugging
window.testEditor = testEditor;
window.testLessonCode = testLessonCode;

// Test function to manually show sidebar
function testSidebar() {
    console.log('Testing sidebar display...');
    
    // Simulate loading a lesson
    const testLesson = {
        title: "Test Lesson",
        goals: ["Test goal"],
        concepts: ["Test concept"],
        explanation: "This is a test lesson to verify the sidebar is working.",
        bcom_example: {
            story: "Test business story",
            code: "printf('Hello World!');",
            expected_output: "Hello World!"
        },
        micro_exercise: "Test exercise",
        hints: ["Test hint 1", "Test hint 2"],
        starter_code: "#include <stdio.h>\n\nint main() {\n    printf('Hello World!\\n');\n    return 0;\n}"
    };
    
    const testData = {
        lessons: [
            { ...testLesson, title: "Lesson 1" },
            { ...testLesson, title: "Lesson 2" },
            { ...testLesson, title: "Lesson 3" }
        ]
    };
    
    currentLessonData = testData;
    loadSpecificLesson(0);
    console.log('Sidebar test completed. Check the output panel.');
}

// Make test function available globally
window.testSidebar = testSidebar;

// Go back to lesson list
function goBackToLessonList() {
    if (currentLessonData) {
        displayLessonList(currentLessonData);
    }
}

// Go back to challenge list
function goBackToChallengeList() {
    if (currentLessonData) {
        displayChallengeList(currentLessonData);
    }
}

// Test function for incomplete #include fix
function testIncompleteInclude() {
    const incompleteCode = `#include

int main() {
    printf("ABC Trading Company\\n");
    printf("Contact: +91-98765-43210\\n");
    printf("Email: info@abctrading.com\\n");
    return 0;
}`;
    
    console.log('Testing incomplete #include fix...');
    console.log('Original code:', incompleteCode);
    
    const fixedCode = fixCommonCodeIssues(incompleteCode, 'c');
    console.log('Fixed code:', fixedCode);
    
    // Set the fixed code in the editor
    editor.setValue(fixedCode);
    console.log('Fixed code loaded into editor. Try running it now!');
}

// Make test function available globally
window.testIncompleteInclude = testIncompleteInclude;

// Back to current lesson function
function backToCurrentLesson() {
    if (currentLessonData) {
        if (currentLessonData.lessons && currentLessonIndex >= 0) {
            loadSpecificLesson(currentLessonIndex);
        } else if (currentLessonData.challenges && currentChallengeIndex >= 0) {
            loadSpecificChallenge(currentChallengeIndex);
        }
    }
}

// Make function available globally
window.backToCurrentLesson = backToCurrentLesson;

// Zoom functionality
let currentZoom = 100;
const ZOOM_STEP = 10;
const MIN_ZOOM = 50;
const MAX_ZOOM = 200;

// Initialize zoom
function initializeZoom() {
    // Load saved zoom level
    const savedZoom = localStorage.getItem('simulator-zoom');
    if (savedZoom) {
        currentZoom = parseInt(savedZoom);
        applyZoom();
    }
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', handleZoomKeyboard);
    
    // Add mouse wheel zoom (Ctrl + Scroll) with better trackpad support
    document.addEventListener('wheel', handleZoomWheel, { passive: false });
    
    // Add touch events for trackpad gestures
    document.addEventListener('gesturestart', handleGestureStart, { passive: false });
    document.addEventListener('gesturechange', handleGestureChange, { passive: false });
    document.addEventListener('gestureend', handleGestureEnd, { passive: false });
}

// Handle trackpad gestures
function handleGestureStart(event) {
    event.preventDefault();
    console.log('Gesture start detected');
}

function handleGestureChange(event) {
    event.preventDefault();
    console.log('Gesture change detected, scale:', event.scale);
    
    // Handle pinch zoom
    if (event.scale > 1.1) {
        // Pinch out - zoom in
        if (currentZoom < MAX_ZOOM) {
            currentZoom += ZOOM_STEP;
            applyZoom();
        }
    } else if (event.scale < 0.9) {
        // Pinch in - zoom out
        if (currentZoom > MIN_ZOOM) {
            currentZoom -= ZOOM_STEP;
            applyZoom();
        }
    }
}

function handleGestureEnd(event) {
    event.preventDefault();
    console.log('Gesture end detected');
}

// Handle mouse wheel zoom (improved for trackpad)
function handleZoomWheel(event) {
    // Support both Ctrl (Windows) and Cmd (Mac)
    if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        event.stopPropagation();
        
        console.log('Zoom wheel event detected:', {
            deltaY: event.deltaY,
            deltaMode: event.deltaMode,
            ctrlKey: event.ctrlKey,
            metaKey: event.metaKey
        });
        
        // Handle both wheel and trackpad events
        let delta = 0;
        
        if (event.deltaY !== undefined) {
            // Standard wheel event
            delta = event.deltaY;
        } else if (event.deltaMode === 1) {
            // Line-based scrolling
            delta = event.deltaY * 33;
        } else if (event.deltaMode === 2) {
            // Page-based scrolling
            delta = event.deltaY * 100;
        }
        
        // Add threshold to prevent accidental zoom
        if (Math.abs(delta) > 5) {
            if (delta < 0) {
                zoomIn();
            } else if (delta > 0) {
                zoomOut();
            }
        }
    }
}

// Make zoom functions available globally
window.zoomIn = zoomIn;
window.zoomOut = zoomOut;
window.resetZoom = resetZoom;

// Test trackpad zoom functionality
function testTrackpadZoom() {
    console.log('=== TRACKPAD ZOOM TEST ===');
    console.log('Current zoom level:', currentZoom);
    console.log('Testing zoom in...');
    zoomIn();
    console.log('New zoom level:', currentZoom);
    
    setTimeout(() => {
        console.log('Testing zoom out...');
        zoomOut();
        console.log('Final zoom level:', currentZoom);
        console.log('=== TRACKPAD TEST COMPLETE ===');
    }, 1000);
}

// Debug function to check event listeners
function debugZoomEvents() {
    console.log('=== ZOOM EVENT DEBUG ===');
    console.log('Event listeners attached:', {
        keyboard: '✓',
        wheel: '✓',
        gesture: '✓'
    });
    console.log('Current zoom:', currentZoom);
    console.log('Zoom range:', MIN_ZOOM, 'to', MAX_ZOOM);
    console.log('Zoom step:', ZOOM_STEP);
    console.log('=== DEBUG COMPLETE ===');
}

// Make debug functions available globally
window.testTrackpadZoom = testTrackpadZoom;
window.debugZoomEvents = debugZoomEvents;

// Show zoom notification with event info
function showZoomNotification(eventType = '') {
    // Remove existing notification
    const existingNotification = document.querySelector('.zoom-notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification
    const notification = document.createElement('div');
    notification.className = 'zoom-notification';
    const eventText = eventType ? ` (${eventType})` : '';
    notification.textContent = `Zoom: ${currentZoom}%${eventText}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--accent-color);
        color: white;
        padding: 0.5rem 1rem;
        border-radius: 6px;
        font-size: 0.9rem;
        font-weight: 600;
        z-index: 1000;
        opacity: 0;
        transform: translateY(-10px);
        transition: all 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    `;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateY(0)';
    }, 10);
    
    // Remove after 2 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(-10px)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 2000);
}

// Zoom in
function zoomIn(eventType = 'button') {
    if (currentZoom < MAX_ZOOM) {
        currentZoom += ZOOM_STEP;
        applyZoom();
        showZoomNotification(eventType);
        console.log(`Zoom in triggered by: ${eventType}`);
    }
}

// Zoom out
function zoomOut(eventType = 'button') {
    if (currentZoom > MIN_ZOOM) {
        currentZoom -= ZOOM_STEP;
        applyZoom();
        showZoomNotification(eventType);
        console.log(`Zoom out triggered by: ${eventType}`);
    }
}

// Reset zoom
function resetZoom(eventType = 'button') {
    currentZoom = 100;
    applyZoom();
    showZoomNotification(eventType);
    console.log(`Zoom reset triggered by: ${eventType}`);
}
