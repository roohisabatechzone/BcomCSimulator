// Global variables
let editor;
let currentTheme = 'light';
let currentLesson = null;
let currentLessonData = null;

// Track current lesson/challenge
let currentLessonIndex = -1;
let currentChallengeIndex = -1;

// Interactive input system
let interactiveInputMode = false;
let inputQueue = [];
let currentInputIndex = 0;
let inputPrompts = [];
let pendingInputs = [];

// Progress tracking
let userProgress = {
    lessons: {},
    challenges: {},
    completedLessons: 0,
    totalLessons: 0,
    completedChallenges: 0,
    totalChallenges: 0
};

// Initialize the application
document.addEventListener('DOMContentLoaded', async function() {
    await initializeMonacoEditor();
    setupEventListeners();
    loadFromLocalStorage();
    loadUserProgress();
    initializeZoom(); // Initialize zoom functionality
    updateProgressDisplay();
    setupTraditionalInputTrigger(); // Setup traditional input to trigger interactive mode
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
                fontSize: 20, // Increased for better readability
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





// Setup event listeners
function setupEventListeners() {
    // Language change
    document.getElementById('language').addEventListener('change', onLanguageChange);
    
    // Save to localStorage on editor change
    editor.onDidChangeModelContent(() => {
        saveToLocalStorage();
        // Reset interactive input state when code changes
        resetInteractiveInputState();
    });
}

// Load lesson
async function loadLesson() {
    const lessonType = document.getElementById('lesson').value;
    if (!lessonType) return;
    
    if (lessonType === 'dashboard') {
        displayDashboard();
        return;
    }
    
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
    html += '<div class="lesson-header">';
    html += '<h3>📚 C Beginner Course</h3>';
    html += '<div class="progress-summary">';
    const completedCount = Object.keys(userProgress.lessons).length;
    const totalCount = data.lessons.length;
    const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    html += `<span class="progress-text">Progress: ${completedCount}/${totalCount} (${percentage}%)</span>`;
    html += '<div class="progress-bar">';
    html += `<div class="progress-fill" style="width: ${percentage}%"></div>`;
    html += '</div>';
    html += '</div>';
    html += '</div>';
    html += '<p>Complete these lessons to learn C programming with business examples:</p>';
    
    data.lessons.forEach((lesson, index) => {
        const isCompleted = userProgress.lessons[lesson.id] && userProgress.lessons[lesson.id].completed;
        html += `<div class="lesson-item ${isCompleted ? 'completed' : ''}" onclick="loadSpecificLesson(${index})">`;
        html += `<div class="lesson-status">`;
        if (isCompleted) {
            html += `<span class="completion-badge">✓</span>`;
        } else {
            html += `<span class="lesson-number">${index + 1}</span>`;
        }
        html += `</div>`;
        html += `<div class="lesson-content">`;
        html += `<h4>${lesson.title}</h4>`;
        html += `<p>${lesson.explanation}</p>`;
        html += `<div class="lesson-meta">`;
        html += `<span class="badge">${lesson.estimated_minutes} min</span>`;
        lesson.badges.forEach(badge => {
            html += `<span class="badge">${badge}</span>`;
        });
        if (isCompleted) {
            html += `<span class="badge completed">Completed</span>`;
        }
        html += `</div>`;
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
    html += '<div class="challenge-header">';
    html += '<h3>🎯 Practice Challenges</h3>';
    html += '<div class="progress-summary">';
    const completedCount = Object.keys(userProgress.challenges).length;
    const totalCount = data.challenges.length;
    const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    html += `<span class="progress-text">Progress: ${completedCount}/${totalCount} (${percentage}%)</span>`;
    html += '<div class="progress-bar">';
    html += `<div class="progress-fill" style="width: ${percentage}%"></div>`;
    html += '</div>';
    html += '</div>';
    html += '</div>';
    html += '<p>Test your skills with these business-focused challenges:</p>';
    
    data.challenges.forEach((challenge, index) => {
        const isCompleted = userProgress.challenges[challenge.id] && userProgress.challenges[challenge.id].completed;
        html += `<div class="challenge-item ${isCompleted ? 'completed' : ''}" onclick="loadSpecificChallenge(${index})">`;
        html += `<div class="challenge-status">`;
        if (isCompleted) {
            html += `<span class="completion-badge">✓</span>`;
        } else {
            html += `<span class="challenge-number">${index + 1}</span>`;
        }
        html += `</div>`;
        html += `<div class="challenge-content">`;
        html += `<h4>${challenge.title}</h4>`;
        html += `<p>${challenge.story}</p>`;
        html += `<div class="challenge-meta">`;
        html += `<span class="badge ${challenge.difficulty}">${challenge.difficulty}</span>`;
        html += `<span class="badge">${challenge.topic}</span>`;
        if (isCompleted) {
            html += `<span class="badge completed">Completed</span>`;
        }
        html += `</div>`;
        html += `</div>`;
        html += `</div>`;
    });
    
    html += '</div>';
    outputContainer.innerHTML = html;
}

// Display progress dashboard
function displayDashboard() {
    const outputContainer = document.getElementById('output');
    
    // Load lesson and challenge data for progress calculation
    const lessonProgress = Object.keys(userProgress.lessons).length;
    const challengeProgress = Object.keys(userProgress.challenges).length;
    
    // Calculate total progress
    const totalLessons = 6; // From c-beginner.json
    const totalChallenges = 3; // From challenges.json
    const totalItems = totalLessons + totalChallenges;
    const completedItems = lessonProgress + challengeProgress;
    const overallProgress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
    
    let html = '<div class="dashboard">';
    html += '<div class="dashboard-header">';
    html += '<h3>📊 Your Learning Progress</h3>';
    html += '<p>Track your journey through C programming with business examples</p>';
    html += '</div>';
    
    // Overall progress
    html += '<div class="progress-overview">';
    html += '<div class="overall-progress">';
    html += '<h4>Overall Progress</h4>';
    html += `<div class="progress-circle" data-progress="${overallProgress}">`;
    html += `<span class="progress-number">${overallProgress}%</span>`;
    html += '</div>';
    html += `<p>${completedItems} of ${totalItems} items completed</p>`;
    html += '</div>';
    
    // Detailed progress
    html += '<div class="detailed-progress">';
    html += '<div class="progress-section">';
    html += '<h4>📚 C Beginner Course</h4>';
    const lessonPercentage = totalLessons > 0 ? Math.round((lessonProgress / totalLessons) * 100) : 0;
    html += `<div class="progress-bar-large">`;
    html += `<div class="progress-fill-large" style="width: ${lessonPercentage}%"></div>`;
    html += '</div>';
    html += `<p>${lessonProgress} of ${totalLessons} lessons completed (${lessonPercentage}%)</p>`;
    html += '</div>';
    
    html += '<div class="progress-section">';
    html += '<h4>🎯 Practice Challenges</h4>';
    const challengePercentage = totalChallenges > 0 ? Math.round((challengeProgress / totalChallenges) * 100) : 0;
    html += `<div class="progress-bar-large">`;
    html += `<div class="progress-fill-large" style="width: ${challengePercentage}%"></div>`;
    html += '</div>';
    html += `<p>${challengeProgress} of ${totalChallenges} challenges completed (${challengePercentage}%)</p>`;
    html += '</div>';
    html += '</div>';
    html += '</div>';
    
    // Recent activity
    html += '<div class="recent-activity">';
    html += '<h4>Recent Activity</h4>';
    
    const recentItems = [];
    
    // Get recent lesson completions
    Object.entries(userProgress.lessons).forEach(([id, data]) => {
        if (data.completedAt) {
            recentItems.push({
                type: 'lesson',
                id: id,
                title: `Lesson: ${id.replace('c-', '').replace('-', ' ').toUpperCase()}`,
                date: new Date(data.completedAt),
                data: data
            });
        }
    });
    
    // Get recent challenge completions
    Object.entries(userProgress.challenges).forEach(([id, data]) => {
        if (data.completedAt) {
            recentItems.push({
                type: 'challenge',
                id: id,
                title: `Challenge: ${id.replace('challenge-', '').replace('-', ' ').toUpperCase()}`,
                date: new Date(data.completedAt),
                data: data
            });
        }
    });
    
    // Sort by date (most recent first)
    recentItems.sort((a, b) => b.date - a.date);
    
    if (recentItems.length > 0) {
        html += '<div class="activity-list">';
        recentItems.slice(0, 5).forEach(item => {
            const timeAgo = getTimeAgo(item.date);
            html += `<div class="activity-item">`;
            html += `<span class="activity-icon">${item.type === 'lesson' ? '📚' : '🎯'}</span>`;
            html += `<div class="activity-content">`;
            html += `<div class="activity-title">${item.title}</div>`;
            html += `<div class="activity-time">Completed ${timeAgo}</div>`;
            html += '</div>';
            html += '</div>';
        });
        html += '</div>';
    } else {
        html += '<p class="no-activity">No activity yet. Start your first lesson!</p>';
    }
    
    html += '</div>';
    
    // Quick actions
    html += '<div class="quick-actions">';
    html += '<h4>Quick Actions</h4>';
    html += '<div class="action-buttons-dashboard">';
    html += '<button class="action-btn" onclick="loadLessonFromDashboard(\'c-beginner\')">📚 Continue Lessons</button>';
    html += '<button class="action-btn" onclick="loadLessonFromDashboard(\'challenges\')">🎯 Try Challenges</button>';
    html += '<button class="action-btn" onclick="exportProgress()">📤 Export Progress</button>';
    html += '<button class="action-btn" onclick="importProgress()">📥 Import Progress</button>';
    html += '<button class="action-btn" onclick="resetProgress()">🔄 Reset Progress</button>';
    html += '</div>';
    html += '</div>';
    
    html += '</div>';
    outputContainer.innerHTML = html;
    
    // Animate progress circles
    animateProgressCircles();
}

// Helper function to get time ago
function getTimeAgo(date) {
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) {
        return 'just now';
    } else if (diffInSeconds < 3600) {
        const minutes = Math.floor(diffInSeconds / 60);
        return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 86400) {
        const hours = Math.floor(diffInSeconds / 3600);
        return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
        const days = Math.floor(diffInSeconds / 86400);
        return `${days} day${days > 1 ? 's' : ''} ago`;
    }
}

// Load lesson from dashboard
function loadLessonFromDashboard(lessonType) {
    document.getElementById('lesson').value = lessonType;
    loadLesson();
}

// Reset progress
function resetProgress() {
    if (confirm('Are you sure you want to reset all your progress? This cannot be undone.')) {
        userProgress = {
            lessons: {},
            challenges: {},
            completedLessons: 0,
            totalLessons: 0,
            completedChallenges: 0,
            totalChallenges: 0
        };
        saveUserProgress();
        displayDashboard();
        showCompletionNotification('Progress reset successfully! 🔄');
    }
}

// Export progress data
function exportProgress() {
    const exportData = {
        userProgress: userProgress,
        exportDate: new Date().toISOString(),
        version: '1.0'
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `c-simulator-progress-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showCompletionNotification('Progress exported successfully! 📤');
}

// Import progress data
function importProgress() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = function(event) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const importData = JSON.parse(e.target.result);
                    
                    // Validate the imported data
                    if (importData.userProgress && importData.version) {
                        if (confirm('This will replace your current progress. Are you sure?')) {
                            userProgress = importData.userProgress;
                            saveUserProgress();
                            displayDashboard();
                            showCompletionNotification('Progress imported successfully! 📥');
                        }
                    } else {
                        alert('Invalid progress file format.');
                    }
                } catch (error) {
                    alert('Error reading progress file: ' + error.message);
                }
            };
            reader.readAsText(file);
        }
    };
    input.click();
}

// Animate progress circles
function animateProgressCircles() {
    const circles = document.querySelectorAll('.progress-circle');
    circles.forEach(circle => {
        const progress = circle.getAttribute('data-progress');
        const degrees = (progress / 100) * 360;
        
        // Update the conic gradient
        circle.style.background = `conic-gradient(var(--accent-color) 0deg ${degrees}deg, var(--bg-tertiary) ${degrees}deg 360deg)`;
        
        // Animate the progress number
        const numberElement = circle.querySelector('.progress-number');
        if (numberElement) {
            let currentProgress = 0;
            const targetProgress = progress;
            const increment = targetProgress / 20; // 20 steps animation
            
            const animate = () => {
                if (currentProgress < targetProgress) {
                    currentProgress = Math.min(currentProgress + increment, targetProgress);
                    numberElement.textContent = Math.round(currentProgress) + '%';
                    requestAnimationFrame(animate);
                }
            };
            animate();
        }
    });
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
    
    // Add completion and navigation buttons
    html += '<div class="lesson-navigation-buttons">';
    if (lessonIndex > 0) {
        html += `<button class="nav-btn prev-btn" onclick="loadSpecificLesson(${lessonIndex - 1})">← Previous Lesson</button>`;
    }
    
    // Add completion button
    const isCompleted = userProgress.lessons[lesson.id] && userProgress.lessons[lesson.id].completed;
    if (!isCompleted) {
        html += `<button class="nav-btn complete-btn" onclick="markLessonCompleted('${lesson.id}')">✓ Mark Complete</button>`;
    } else {
        html += `<button class="nav-btn completed-btn" disabled>✓ Completed</button>`;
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
    
    // Add completion and navigation buttons
    html += '<div class="lesson-navigation-buttons">';
    if (challengeIndex > 0) {
        html += `<button class="nav-btn prev-btn" onclick="loadSpecificChallenge(${challengeIndex - 1})">← Previous Challenge</button>`;
    }
    
    // Add completion button
    const isCompleted = userProgress.challenges[challenge.id] && userProgress.challenges[challenge.id].completed;
    if (!isCompleted) {
        html += `<button class="nav-btn complete-btn" onclick="markChallengeCompleted('${challenge.id}')">✓ Mark Complete</button>`;
    } else {
        html += `<button class="nav-btn completed-btn" disabled>✓ Completed</button>`;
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

    // Reset interactive input state for fresh start
    resetInteractiveInputState();

    // Check if we should use interactive input
    console.log('🔍 Checking for interactive input...');
    console.log('Current interactiveInputMode:', interactiveInputMode);
    console.log('Code contains scanf:', code.includes('scanf'));
    
    if (!interactiveInputMode && setupInteractiveInput(code)) {
        console.log('✅ Interactive input mode activated!');
        // Interactive input mode activated, don't run code yet
        return;
    }
    
    console.log('❌ Interactive input not activated, proceeding with normal execution');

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
                mode
            })
        });
        
        const data = await response.json();
        
        // Debug: Log the output to see what we're getting
        console.log('Raw output from server:', data.output);
        console.log('Output type:', typeof data.output);
        console.log('Output length:', data.output ? data.output.length : 0);
        
        if (data.success) {
            showOutput(data.output, 'success');
            
            // Auto-complete lesson/challenge if user is in one
            if (currentLessonData && currentLessonIndex >= 0) {
                const lesson = currentLessonData.lessons[currentLessonIndex];
                if (lesson && !userProgress.lessons[lesson.id]) {
                    // Check if output matches expected (basic check)
                    const expectedOutput = lesson.bcom_example.expected_output.toLowerCase();
                    const actualOutput = data.output.toLowerCase();
                    if (actualOutput.includes(expectedOutput.replace(/\n/g, ' ').trim()) || 
                        actualOutput.includes('hello') || 
                        actualOutput.includes('world')) {
                        markLessonCompleted(lesson.id);
                        showCompletionNotification('Lesson completed! 🎉');
                    }
                }
            } else if (currentLessonData && currentChallengeIndex >= 0) {
                const challenge = currentLessonData.challenges[currentChallengeIndex];
                if (challenge && !userProgress.challenges[challenge.id]) {
                    // For challenges, mark as completed if code runs successfully
                    markChallengeCompleted(challenge.id);
                    showCompletionNotification('Challenge completed! 🎉');
                }
            }
            
            // Show back to lessons button if user is in a lesson or challenge
            if (currentLessonData && (currentLessonIndex >= 0 || currentChallengeIndex >= 0)) {
                showBackToLessonsButton();
            }
        } else {
            showOutput(data.output, 'error');
            
            // Show back to lessons button even on error if user is in a lesson or challenge
            if (currentLessonData && (currentLessonIndex >= 0 || currentChallengeIndex >= 0)) {
                showBackToLessonsButton();
            }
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
    console.log('🚨 FIX FUNCTION CALLED! 🚨');
    console.log('🔧 === FIXING CODE ISSUES === 🔧');
    console.log('Original code:', code);
    console.log('Language:', language);
    console.log('Contains printf:', code.includes('printf'));
    console.log('Contains scanf:', code.includes('scanf'));
    console.log('Contains #include <stdio.h>:', code.includes('#include <stdio.h>'));
    console.log('Contains #include<stdio.h>:', code.includes('#include<stdio.h>'));
    console.log('Contains incomplete #include:', code.includes('#include') && !code.includes('#include <') && !code.includes('#include "'));
    
    // Fix incomplete #include statements
    if (language === 'c') {
            // Fix standalone #include without header (most common case)
    if (code.includes('#include') && !code.includes('#include <') && !code.includes('#include "') && !code.includes('#include<stdio.h>') && !code.includes('#include "stdio.h"')) {
        console.log('Found standalone #include, replacing with stdio.h');
        // Replace any line that contains just #include with #include <stdio.h>
        code = code.replace(/^#include\s*$/gm, '#include <stdio.h>');
        console.log('Code after fixing standalone #include:', code);
    }
    
    // Fix missing total calculation in business examples
    console.log('🔍 Checking for total calculation patterns...');
    console.log('Code contains total_cost:', code.includes('total_cost'));
    console.log('Code contains total:', code.includes('total'));
    console.log('Code contains Total:', code.includes('Total'));
    
    if ((code.includes('total_cost') || code.includes('total') || code.includes('Total')) && 
        !code.includes('total_cost =') && !code.includes('total_cost=') && 
        !code.includes('total =') && !code.includes('total=') &&
        !code.includes('Total =') && !code.includes('Total=') &&
        !code.includes('total_cost = quantity') && !code.includes('total = quantity')) {
        
        console.log('Found missing total calculation, adding it');
        console.log('Code contains total variables:', {
            hasTotalCost: code.includes('total_cost'),
            hasTotal: code.includes('total'),
            hasTotalCapital: code.includes('Total')
        });
        
        // Look for common patterns where total is declared but not calculated
        const totalPatterns = [
            { var: 'total_cost', calc: 'total_cost = quantity * price_per_item;' },
            { var: 'total', calc: 'total = quantity * price;' },
            { var: 'Total', calc: 'Total = quantity * price;' }
        ];
        
        // Also check for the specific lesson pattern where total = 0 needs to be calculated
        console.log('🔍 Checking for lesson pattern: float total = 0;');
        console.log('Has float total = 0;:', code.includes('float total = 0;'));
        console.log('Has quantity:', code.includes('quantity'));
        console.log('Has price:', code.includes('price'));
        console.log('Already has calculation:', code.includes('total = quantity * price;'));
        
        if (code.includes('float total = 0;') && code.includes('quantity') && code.includes('price') && !code.includes('total = quantity * price;')) {
            console.log('Found lesson pattern with total = 0, adding calculation');
            const lines = code.split('\n');
            for (let i = 0; i < lines.length; i++) {
                if (lines[i].includes('float total = 0;')) {
                    lines.splice(i + 1, 0, '    total = quantity * price;');
                    code = lines.join('\n');
                    console.log('Added calculation for lesson pattern: total = quantity * price;');
                    console.log('Updated code after lesson fix:', code);
                    break;
                }
            }
        }
        
        console.log('Total patterns to check:', totalPatterns);
        
        for (const pattern of totalPatterns) {
            console.log('Checking pattern:', pattern.var);
            console.log('Code includes pattern var:', code.includes(pattern.var));
            console.log('Code includes pattern var with semicolon:', code.includes(`${pattern.var};`));
            console.log('Code includes pattern var = 0;:', code.includes(`${pattern.var} = 0;`));
            console.log('Code includes pattern var = 0:', code.includes(`${pattern.var} = 0`));
            
            if (code.includes(pattern.var) && 
                (code.includes(`${pattern.var};`) || code.includes(`${pattern.var} = 0;`) || code.includes(`${pattern.var} = 0`))) {
                
                console.log('Pattern matched:', pattern.var);
                
                // Find the line with quantity and price declarations
                const lines = code.split('\n');
                let quantityLine = -1;
                let priceLine = -1;
                let totalDeclLine = -1;
                
                for (let i = 0; i < lines.length; i++) {
                    if (lines[i].includes('quantity') && lines[i].includes('=')) {
                        quantityLine = i;
                        console.log('Found quantity line:', i, lines[i]);
                    }
                    if ((lines[i].includes('price') || lines[i].includes('Price')) && lines[i].includes('=')) {
                        priceLine = i;
                        console.log('Found price line:', i, lines[i]);
                    }
                    if (lines[i].includes(pattern.var) && (lines[i].includes(';') || lines[i].includes('='))) {
                        totalDeclLine = i;
                        console.log('Found total declaration line:', i, lines[i]);
                    }
                }
                
                console.log('Line positions:', { quantityLine, priceLine, totalDeclLine });
                
                // If we found the pattern, add the calculation
                if (quantityLine >= 0 && priceLine >= 0 && totalDeclLine >= 0) {
                    const calculationLine = `    ${pattern.calc}`;
                    lines.splice(totalDeclLine + 1, 0, calculationLine);
                    code = lines.join('\n');
                    console.log('Added total calculation:', calculationLine);
                    console.log('Updated code:', code);
                    break; // Only add one calculation
                } else {
                    console.log('Could not find all required lines for pattern:', pattern.var);
                }
            }
        }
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
    console.log('🔧 === END FIXING CODE ISSUES === 🔧');
    
    return code;
}

// Test function to verify the total calculation fix
function testTotalCalculationFix() {
    console.log('🧪 Testing total calculation fix...');
    
    const testCode = `#include <stdio.h>

int main() {
    int quantity = 3;
    float price = 10.50;
    
    // TODO: Calculate total cost
    float total = 0;
    
    printf("Quantity: %d\\n", quantity);
    printf("Price: Rs. %.2f\\n", price);
    printf("Total: Rs. %.2f\\n", total);
    return 0;
}`;
    
    console.log('Original code:', testCode);
    const fixedCode = fixCommonCodeIssues(testCode, 'c');
    console.log('Fixed code:', fixedCode);
    
    const hasCalculation = fixedCode.includes('total = quantity * price;');
    console.log('✅ Calculation added:', hasCalculation);
    
    return hasCalculation;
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
        
        // Add back to lessons button in the reference header
        html += '<div class="reference-actions">';
        html += '<button class="back-to-lessons-btn-inline" onclick="goBackToLessonSelection()">📚 Back to Lessons</button>';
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
            html += `</div>`;
            
            html += `<div class="reference-section">`;
            html += `<h6>💡 Hints</h6>`;
            html += '<ul>';
            challenge.hints.forEach(hint => {
                html += `<li>${hint}</li>`;
            });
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
            // Debug: Log the content being displayed
            console.log('Content to display:', content);
            console.log('Content contains newlines:', content.includes('\n'));
            console.log('Content with escaped newlines:', content.replace(/\n/g, '\\n'));
            
            // Ensure proper line formatting by preserving newlines and spaces
            const formattedContent = content
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/\r\n/g, '\n')  // Normalize Windows line endings
                .replace(/\r/g, '\n')    // Handle old Mac line endings
                .replace(/\n/g, '\n');   // Ensure Unix line endings
            
            // Use pre tag to preserve formatting and newlines
            html += `<pre class="success-output">${formattedContent}</pre>`;
        }
        
        html += '</div>'; // Close program-output
        html += '</div>'; // Close output-with-lesson
        
    } else {
        // Regular output display (not in a lesson)
        html += '<div class="output-header">';
        html += '<div class="output-controls">';
        html += '<button class="clear-btn" onclick="clearOutput()">Clear</button>';
        // Add back to lessons button if we have lesson data
        if (currentLessonData) {
            html += '<button class="back-to-lessons-btn-inline" onclick="goBackToLessonSelection()">📚 Back to Lessons</button>';
        }
        html += '</div>';
        html += '</div>';
        
        if (isError) {
            html += `<div class="error-output">${content}</div>`;
        } else {
            // Ensure proper line formatting by preserving newlines and spaces
            const formattedContent = content
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/\r\n/g, '\n')  // Normalize Windows line endings
                .replace(/\r/g, '\n')    // Handle old Mac line endings
                .replace(/\n/g, '\n');   // Ensure Unix line endings
            
            // Use pre tag to preserve formatting and newlines
            html += `<pre class="success-output">${formattedContent}</pre>`;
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
        resetInteractiveInput(); // Clear interactive input if active
        saveToLocalStorage();
    }
}

// Reset interactive input state when code changes
function resetInteractiveInputState() {
    console.log('🔄 Resetting interactive input state');
    interactiveInputMode = false;
    currentInputIndex = 0;
    inputPrompts = [];
    pendingInputs = [];
    
    // Show traditional input section
    showTraditionalInput();
    
    // Clear interactive input container
    const inputContainer = document.getElementById('input-container');
    if (inputContainer) {
        inputContainer.innerHTML = '';
    }
}

// Setup traditional input to trigger interactive mode
function setupTraditionalInputTrigger() {
    const inputField = document.getElementById('input');
    const inputSection = document.querySelector('.input-section');
    
    if (inputField) {
        // Add click event to trigger interactive input
        inputField.addEventListener('click', function() {
            console.log('🎯 Traditional input field clicked');
            const code = editor.getValue();
            if (code.includes('scanf') && !interactiveInputMode) {
                console.log('✅ Triggering interactive input from traditional input click');
                setupInteractiveInput(code);
            }
        });
        
        // Add focus event to trigger interactive input
        inputField.addEventListener('focus', function() {
            console.log('🎯 Traditional input field focused');
            const code = editor.getValue();
            if (code.includes('scanf') && !interactiveInputMode) {
                console.log('✅ Triggering interactive input from traditional input focus');
                setupInteractiveInput(code);
            }
        });
        
        // Add visual indicator that it can trigger interactive mode
        inputField.placeholder = 'Enter input for your program... (Click to use interactive input if available)';
        inputField.title = 'Click here to use interactive input prompts if your code uses scanf';
    }
    
    if (inputSection) {
        // Add a small indicator in the input section
        const label = inputSection.querySelector('label');
        if (label) {
            label.innerHTML = 'Input (stdin): <span style="font-size: 0.8em; color: #667eea; font-weight: normal;">(Click to use interactive input)</span>';
        }
    }
}

// Clear output
function clearOutput() {
    const outputContainer = document.getElementById('output');
    
    // Check if this is the first time loading the app
    const isFirstTime = !localStorage.getItem('c-simulator-first-load');
    
    if (isFirstTime) {
        // Show enhanced welcome screen for first-time users
        outputContainer.innerHTML = `
            <div class="welcome-screen">
                <div class="welcome-header">
                    <h2>🚀 Welcome to C/C++ Simulator!</h2>
                    <p>Your journey to mastering C programming with business examples starts here</p>
                </div>
                
                <div class="welcome-features">
                    <div class="feature-grid">
                        <div class="feature-card">
                            <div class="feature-icon">📚</div>
                            <h4>Interactive Lessons</h4>
                            <p>Learn C programming with real business examples and step-by-step guidance</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">🎯</div>
                            <h4>Practice Challenges</h4>
                            <p>Test your skills with hands-on challenges designed for business scenarios</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">🔒</div>
                            <h4>Safe Execution</h4>
                            <p>Run code safely with sandboxed execution and timeout protection</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">📊</div>
                            <h4>Progress Tracking</h4>
                            <p>Track your learning progress and celebrate your achievements</p>
                        </div>
                    </div>
                </div>
                
                <div class="welcome-actions">
                    <h4>Ready to start learning?</h4>
                    <div class="welcome-buttons">
                        <button class="welcome-btn primary" onclick="loadLessonFromDashboard('c-beginner')">
                            📚 Start C Beginner Course
                        </button>
                        <button class="welcome-btn secondary" onclick="loadLessonFromDashboard('challenges')">
                            🎯 Try Practice Challenges
                        </button>
                        <button class="welcome-btn secondary" onclick="loadLessonFromDashboard('dashboard')">
                            📊 View Progress Dashboard
                        </button>
                    </div>
                </div>
                
                <div class="welcome-tips">
                    <h4>💡 Quick Tips:</h4>
                    <ul>
                        <li>Use <kbd>Ctrl+Enter</kbd> to run your code quickly</li>
                        <li>Press <kbd>Ctrl+S</kbd> to download your code</li>
                        <li>Use <kbd>Ctrl+Shift+F</kbd> to format your code</li>
                        <li>Toggle between light and dark themes with the 🌙 button</li>
                    </ul>
                </div>
            </div>
        `;
        
        // Mark as not first time
        localStorage.setItem('c-simulator-first-load', 'true');
    } else {
        // Show regular welcome message for returning users
        outputContainer.innerHTML = `
            <div class="welcome-message">
                <h4>Welcome back to Universal C/C++ Simulator!</h4>
                <p>✨ Features:</p>
                <ul>
                    <li>🔒 Sandboxed execution with timeout protection</li>
                    <li>📝 Syntax highlighting with Monaco Editor</li>
                    <li>🎨 Dark/Light theme toggle</li>
                    <li>📚 Code templates and examples</li>
                    <li>⚙️ Configurable compiler flags</li>
                    <li>📁 Multi-file project support</li>
                    <li>⏱️ Real-time execution monitoring</li>
                    <li>📊 Progress tracking and achievements</li>
                </ul>
                <p>Select a lesson or start coding!</p>
            </div>
        `;
    }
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

// Load user progress from localStorage
function loadUserProgress() {
    try {
        const savedProgress = JSON.parse(localStorage.getItem('c-simulator-progress'));
        if (savedProgress) {
            userProgress = { ...userProgress, ...savedProgress };
        }
    } catch (error) {
        console.error('Failed to load user progress:', error);
    }
}

// Save user progress to localStorage
function saveUserProgress() {
    try {
        localStorage.setItem('c-simulator-progress', JSON.stringify(userProgress));
    } catch (error) {
        console.error('Failed to save user progress:', error);
    }
}

// Mark lesson as completed
function markLessonCompleted(lessonId) {
    if (!userProgress.lessons[lessonId]) {
        userProgress.lessons[lessonId] = {
            completed: true,
            completedAt: new Date().toISOString(),
            attempts: 1
        };
        userProgress.completedLessons++;
        saveUserProgress();
        updateProgressDisplay();
    }
}

// Mark challenge as completed
function markChallengeCompleted(challengeId) {
    if (!userProgress.challenges[challengeId]) {
        userProgress.challenges[challengeId] = {
            completed: true,
            completedAt: new Date().toISOString(),
            attempts: 1
        };
        userProgress.completedChallenges++;
        saveUserProgress();
        updateProgressDisplay();
    }
}

// Update progress display in the UI
function updateProgressDisplay() {
    // Update lesson progress if we're in a lesson
    if (currentLessonData && currentLessonData.lessons) {
        userProgress.totalLessons = currentLessonData.lessons.length;
        userProgress.completedLessons = Object.keys(userProgress.lessons).length;
    }
    
    // Update challenge progress if we're in challenges
    if (currentLessonData && currentLessonData.challenges) {
        userProgress.totalChallenges = currentLessonData.challenges.length;
        userProgress.completedChallenges = Object.keys(userProgress.challenges).length;
    }
    
    // Update progress in sidebar if it exists
    const progressElements = document.querySelectorAll('.progress-indicator');
    progressElements.forEach(element => {
        if (currentLessonData && currentLessonData.lessons) {
            const percentage = userProgress.totalLessons > 0 ? 
                Math.round((userProgress.completedLessons / userProgress.totalLessons) * 100) : 0;
            element.textContent = `${userProgress.completedLessons}/${userProgress.totalLessons} (${percentage}%)`;
        } else if (currentLessonData && currentLessonData.challenges) {
            const percentage = userProgress.totalChallenges > 0 ? 
                Math.round((userProgress.completedChallenges / userProgress.totalChallenges) * 100) : 0;
            element.textContent = `${userProgress.completedChallenges}/${userProgress.totalChallenges} (${percentage}%)`;
        }
    });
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
    
    // Initialize zoom slider
    initializeZoomSlider();
    
    // Initialize bottom zoom slider
    initializeBottomZoomSlider();
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', handleZoomKeyboard);
    
    // Add mouse wheel zoom (Ctrl + Scroll) with better trackpad support
    document.addEventListener('wheel', handleZoomWheel, { passive: false });
    
    // Add touch events for trackpad gestures
    document.addEventListener('gesturestart', handleGestureStart, { passive: false });
    document.addEventListener('gesturechange', handleGestureChange, { passive: false });
    document.addEventListener('gestureend', handleGestureEnd, { passive: false });
    
    // Debug: Check if zoom controls are visible
    console.log('Zoom controls initialized');
    const zoomControls = document.querySelector('.zoom-controls');
    if (zoomControls) {
        console.log('Zoom controls found:', zoomControls);
        console.log('Zoom controls display:', getComputedStyle(zoomControls).display);
        console.log('Zoom controls visibility:', getComputedStyle(zoomControls).visibility);
    } else {
        console.log('Zoom controls not found!');
    }
}

// Initialize zoom slider
function initializeZoomSlider() {
    const slider = document.getElementById('zoom-slider');
    if (slider) {
        // Set initial value
        slider.value = currentZoom;
        
        // Add event listener for slider changes
        slider.addEventListener('input', function() {
            const newZoom = parseInt(this.value);
            if (newZoom !== currentZoom) {
                currentZoom = newZoom;
                applyZoom();
                showZoomNotification('slider');
            }
        });
        
        console.log('Zoom slider initialized');
    }
}

// Initialize bottom zoom slider
function initializeBottomZoomSlider() {
    const bottomSlider = document.getElementById('bottom-zoom-slider');
    const bottomValue = document.getElementById('bottom-zoom-value');
    
    if (bottomSlider && bottomValue) {
        // Set initial value
        bottomSlider.value = currentZoom;
        bottomValue.textContent = currentZoom + '%';
        
        // Add event listener for slider changes
        bottomSlider.addEventListener('input', function() {
            const newZoom = parseInt(this.value);
            if (newZoom !== currentZoom) {
                currentZoom = newZoom;
                applyZoom();
                bottomValue.textContent = currentZoom + '%';
                showZoomNotification('bottom-slider');
            }
        });
        
        console.log('Bottom zoom slider initialized');
    }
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
        zoomIn('gesture');
    } else if (event.scale < 0.9) {
        // Pinch in - zoom out
        zoomOut('gesture');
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
                zoomIn('wheel');
            } else if (delta > 0) {
                zoomOut('wheel');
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

// Test zoom button functionality
function testZoomButtons() {
    console.log('=== ZOOM BUTTON TEST ===');
    console.log('Current zoom level:', currentZoom);
    
    // Test zoom in
    console.log('Testing Zoom In button...');
    zoomIn('test');
    
    setTimeout(() => {
        console.log('After zoom in:', currentZoom);
        
        // Test zoom out
        console.log('Testing Zoom Out button...');
        zoomOut('test');
        
        setTimeout(() => {
            console.log('After zoom out:', currentZoom);
            console.log('=== ZOOM BUTTON TEST COMPLETE ===');
        }, 500);
    }, 500);
}

window.testZoomButtons = testZoomButtons;

// Scroll to top function
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// Handle scroll events for scroll-to-top button
function handleScroll() {
    const scrollButton = document.getElementById('scroll-to-top');
    if (scrollButton) {
        if (window.scrollY > 300) {
            scrollButton.classList.add('show');
        } else {
            scrollButton.classList.remove('show');
        }
    }
}

// Add scroll event listener
document.addEventListener('scroll', handleScroll);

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
        font-size: 1.1rem;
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

// Show completion notification
function showCompletionNotification(message) {
    // Remove existing completion notification
    const existingNotification = document.querySelector('.completion-notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification
    const notification = document.createElement('div');
    notification.className = 'completion-notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%) translateY(-10px);
        background: var(--success-color);
        color: white;
        padding: 1rem 2rem;
        border-radius: 8px;
        font-size: 1.2rem;
        font-weight: 600;
        z-index: 1000;
        opacity: 0;
        transition: all 0.3s ease;
        box-shadow: 0 6px 20px rgba(0,0,0,0.3);
        text-align: center;
        min-width: 300px;
    `;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(-50%) translateY(0)';
    }, 10);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(-50%) translateY(-10px)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Show back to lessons button
function showBackToLessonsButton() {
    // Remove existing back to lessons button
    const existingButton = document.querySelector('.back-to-lessons-btn');
    if (existingButton) {
        existingButton.remove();
    }
    
    // Create button
    const button = document.createElement('button');
    button.className = 'back-to-lessons-btn';
    button.innerHTML = '📚 Back to Lessons';
    button.onclick = goBackToLessonSelection;
    button.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: var(--accent-color);
        color: white;
        border: none;
        padding: 0.75rem 1.5rem;
        border-radius: 8px;
        font-size: 1.2rem;
        font-weight: 600;
        cursor: pointer;
        z-index: 1000;
        opacity: 0;
        transform: translateY(20px);
        transition: all 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        gap: 0.5rem;
    `;
    
    document.body.appendChild(button);
    
    // Animate in
    setTimeout(() => {
        button.style.opacity = '1';
        button.style.transform = 'translateY(0)';
    }, 100);
    
    // Auto-hide after 10 seconds
    setTimeout(() => {
        button.style.opacity = '0';
        button.style.transform = 'translateY(20px)';
        setTimeout(() => {
            if (button.parentNode) {
                button.parentNode.removeChild(button);
            }
        }, 300);
    }, 10000);
}

// Go back to lesson selection
function goBackToLessonSelection() {
    // Reset lesson/challenge tracking
    currentLessonIndex = -1;
    currentChallengeIndex = -1;
    
    // Clear the output and show lesson selection
    if (currentLessonData) {
        if (currentLessonData.lessons) {
            displayLessonList(currentLessonData);
        } else if (currentLessonData.challenges) {
            displayChallengeList(currentLessonData);
        }
    } else {
        // If no current lesson data, go back to lesson selector
        document.getElementById('lesson').value = '';
        clearOutput();
    }
    
    // Remove the back to lessons button
    const button = document.querySelector('.back-to-lessons-btn');
    if (button) {
        button.remove();
    }
}

// Zoom in
function zoomIn(eventType = 'button') {
    console.log(`ZoomIn called with eventType: ${eventType}, currentZoom: ${currentZoom}`);
    if (currentZoom < MAX_ZOOM) {
        currentZoom += ZOOM_STEP;
        applyZoom();
        showZoomNotification(eventType);
        console.log(`Zoom in triggered by: ${eventType}, new zoom: ${currentZoom}`);
    } else {
        console.log(`Zoom in blocked - already at max zoom: ${currentZoom}`);
    }
}

// Zoom out
function zoomOut(eventType = 'button') {
    console.log(`ZoomOut called with eventType: ${eventType}, currentZoom: ${currentZoom}`);
    if (currentZoom > MIN_ZOOM) {
        currentZoom -= ZOOM_STEP;
        applyZoom();
        showZoomNotification(eventType);
        console.log(`Zoom out triggered by: ${eventType}, new zoom: ${currentZoom}`);
    } else {
        console.log(`Zoom out blocked - already at min zoom: ${currentZoom}`);
    }
}

// Reset zoom
function resetZoom(eventType = 'button') {
    currentZoom = 100;
    applyZoom();
    showZoomNotification(eventType);
    console.log(`Zoom reset triggered by: ${eventType}`);
}

// Apply zoom to the entire interface
function applyZoom() {
    console.log(`Applying zoom: ${currentZoom}% (scale: ${currentZoom / 100})`);
    
    // Update zoom level display with animation
    const zoomLevelElement = document.getElementById('zoom-level');
    if (zoomLevelElement) {
        // Add a subtle scale animation
        zoomLevelElement.style.transform = 'scale(1.1)';
        zoomLevelElement.style.transition = 'transform 0.2s ease';
        
        setTimeout(() => {
            zoomLevelElement.textContent = `${currentZoom}%`;
            zoomLevelElement.style.transform = 'scale(1)';
        }, 100);
        
        setTimeout(() => {
            zoomLevelElement.style.transform = '';
        }, 300);
        
        // Update tooltip with current zoom level
        zoomLevelElement.title = `Current zoom level: ${currentZoom}%`;
        
        // Add visual feedback for zoom level
        if (currentZoom > 100) {
            zoomLevelElement.style.color = 'var(--accent-color)';
        } else if (currentZoom < 100) {
            zoomLevelElement.style.color = 'var(--text-secondary)';
        } else {
            zoomLevelElement.style.color = 'var(--text-primary)';
        }
    }
    
    // Update zoom slider
    const zoomSlider = document.getElementById('zoom-slider');
    if (zoomSlider && parseInt(zoomSlider.value) !== currentZoom) {
        zoomSlider.value = currentZoom;
    }
    
    // Update bottom zoom slider
    const bottomSlider = document.getElementById('bottom-zoom-slider');
    const bottomValue = document.getElementById('bottom-zoom-value');
    if (bottomSlider && parseInt(bottomSlider.value) !== currentZoom) {
        bottomSlider.value = currentZoom;
    }
    if (bottomValue) {
        bottomValue.textContent = currentZoom + '%';
    }
    
    // Apply zoom to the body
    document.body.style.transform = `scale(${currentZoom / 100})`;
    document.body.style.transformOrigin = 'top left';
    
    // Enable scrolling when zoomed out
    if (currentZoom < 100) {
        document.body.style.overflow = 'auto';
        document.body.style.height = 'auto';
        document.body.style.minHeight = '100vh';
        document.body.classList.add('zoom-out');
    } else {
        document.body.style.overflow = 'hidden';
        document.body.style.height = '100vh';
        document.body.classList.remove('zoom-out');
    }
    
    // Adjust container height to account for zoom
    const container = document.querySelector('.container');
    if (container) {
        if (currentZoom < 100) {
            // When zoomed out, allow container to expand
            container.style.height = 'auto';
            container.style.minHeight = `${100 * (100 / currentZoom)}vh`;
            container.style.overflow = 'visible';
        } else {
            // When zoomed in, maintain fixed height
            container.style.height = `${100 * (100 / currentZoom)}vh`;
            container.style.overflow = 'hidden';
        }
    }
    
    // Save zoom level to localStorage
    localStorage.setItem('simulator-zoom', currentZoom.toString());
    
    // Update Monaco editor if it exists
    if (editor && editor.layout) {
        setTimeout(() => {
            editor.layout();
        }, 100);
    }
}

// Handle zoom keyboard shortcuts
function handleZoomKeyboard(event) {
    // Ctrl/Cmd + Plus to zoom in
    if ((event.ctrlKey || event.metaKey) && event.key === '=') {
        event.preventDefault();
        zoomIn('keyboard');
    }
    
    // Ctrl/Cmd + Minus to zoom out
    if ((event.ctrlKey || event.metaKey) && event.key === '-') {
        event.preventDefault();
        zoomOut('keyboard');
    }
    
    // Ctrl/Cmd + 0 to reset zoom
    if ((event.ctrlKey || event.metaKey) && event.key === '0') {
        event.preventDefault();
        resetZoom('keyboard');
    }
}

// Enhanced zoom wheel handler with better trackpad support
function handleZoomWheel(event) {
    // Support both Ctrl (Windows) and Cmd (Mac)
    if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        event.stopPropagation();
        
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
                zoomIn('wheel');
            } else if (delta > 0) {
                zoomOut('wheel');
            }
        }
    }
}

// Add CSS for zoom notifications
const zoomNotificationStyle = document.createElement('style');
zoomNotificationStyle.textContent = `
    .zoom-notification {
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--accent-color);
        color: white;
        padding: 0.5rem 1rem;
        border-radius: 6px;
        font-size: 1.1rem;
        font-weight: 600;
        z-index: 1000;
        opacity: 0;
        transform: translateY(-10px);
        transition: all 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    }
    
    .zoom-notification.show {
        opacity: 1;
        transform: translateY(0);
    }
`;
document.head.appendChild(zoomNotificationStyle);

// Interactive input system functions
function setupInteractiveInput(code) {
    console.log('🔧 setupInteractiveInput called');
    console.log('Code:', code);
    
    // Check if code contains scanf statements
    const scanfMatches = code.match(/scanf\s*\([^)]+\)/g);
    console.log('scanfMatches:', scanfMatches);
    
    if (scanfMatches && scanfMatches.length > 0) {
        console.log('✅ Found scanf statements, setting up interactive input');
        interactiveInputMode = true;
        inputPrompts = [];
        pendingInputs = [];
        currentInputIndex = 0;
        
        // Extract printf statements that come before scanf (prompts)
        const lines = code.split('\n');
        let promptIndex = 0;
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line.includes('scanf')) {
                console.log(`Found scanf at line ${i}:`, line);
                // Find the corresponding printf prompt (usually the line before)
                if (i > 0 && lines[i-1].includes('printf')) {
                    const promptMatch = lines[i-1].match(/printf\s*\(\s*"([^"]+)"[^)]*\)/);
                    if (promptMatch) {
                        inputPrompts[promptIndex] = promptMatch[1].replace(/\\n/g, '').trim();
                        console.log(`Found prompt for scanf ${promptIndex}:`, inputPrompts[promptIndex]);
                    }
                }
                promptIndex++;
            }
        }
        
        console.log('Final inputPrompts:', inputPrompts);
        
        // If we found scanf statements, show the first prompt
        if (inputPrompts.length > 0) {
            console.log('✅ Showing interactive input prompt');
            showInteractiveInputPrompt();
        } else {
            console.log('❌ No prompts found, not showing interactive input');
        }
        
        return true;
    }
    
    console.log('❌ No scanf statements found');
    return false;
}

function showInteractiveInputPrompt() {
    console.log('🎯 showInteractiveInputPrompt called');
    const inputContainer = document.getElementById('input-container');
    console.log('inputContainer found:', !!inputContainer);
    
    const currentPrompt = inputPrompts[currentInputIndex];
    console.log('currentPrompt:', currentPrompt);
    console.log('currentInputIndex:', currentInputIndex);
    console.log('inputPrompts.length:', inputPrompts.length);
    
    if (currentPrompt && currentInputIndex < inputPrompts.length) {
        console.log('✅ Creating interactive input HTML');
        let html = '<div class="interactive-input">';
        html += '<div class="input-prompt">';
        html += `<label for="interactive-input-field">${currentPrompt}</label>`;
        html += '</div>';
        html += '<div class="input-field-container">';
        html += '<input type="text" id="interactive-input-field" placeholder="Enter your input..." />';
        html += '<button onclick="submitInteractiveInput()" class="submit-input-btn">Submit</button>';
        html += '</div>';
        html += '<div class="input-progress">';
        html += `<span>Input ${currentInputIndex + 1} of ${inputPrompts.length}</span>`;
        html += '</div>';
        html += '<div class="input-mode-info">';
        html += '<small style="color: #667eea; font-style: italic;">💡 You can also use the traditional input field above for batch input</small>';
        html += '</div>';
        html += '</div>';
        
        console.log('HTML to insert:', html);
        inputContainer.innerHTML = html;
        console.log('✅ HTML inserted into input-container');
        
        // Debug: Check if the interactive input is actually visible
        setTimeout(() => {
            const interactiveInput = document.querySelector('.interactive-input');
            console.log('Interactive input element found:', !!interactiveInput);
            if (interactiveInput) {
                console.log('Interactive input display style:', window.getComputedStyle(interactiveInput).display);
                console.log('Interactive input visibility:', window.getComputedStyle(interactiveInput).visibility);
                console.log('Interactive input opacity:', window.getComputedStyle(interactiveInput).opacity);
                console.log('Interactive input position:', window.getComputedStyle(interactiveInput).position);
                console.log('Interactive input z-index:', window.getComputedStyle(interactiveInput).zIndex);
                
                // Force show if not visible
                const computedStyle = window.getComputedStyle(interactiveInput);
                if (computedStyle.display === 'none' || computedStyle.visibility === 'hidden' || computedStyle.opacity === '0') {
                    console.log('⚠️ Interactive input not visible, forcing display...');
                    interactiveInput.style.display = 'block';
                    interactiveInput.style.visibility = 'visible';
                    interactiveInput.style.opacity = '1';
                    interactiveInput.style.position = 'relative';
                    interactiveInput.style.zIndex = '1000';
                }
            } else {
                console.log('❌ Interactive input element not found in DOM');
            }
        }, 100);
        
        // Focus on input field and handle Enter key
        const inputField = document.getElementById('interactive-input-field');
        console.log('inputField found:', !!inputField);
        if (inputField) {
            inputField.focus();
            inputField.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    submitInteractiveInput();
                }
            });
        }
    } else {
        console.log('❌ Cannot show interactive input prompt - missing prompt or index out of range');
    }
}

function submitInteractiveInput() {
    console.log('🎯 submitInteractiveInput called');
    const inputField = document.getElementById('interactive-input-field');
    const value = inputField.value.trim();
    
    console.log('Input value:', value);
    console.log('Current input index:', currentInputIndex);
    console.log('Total prompts:', inputPrompts.length);
    console.log('Pending inputs so far:', pendingInputs);
    
    if (value) {
        // Validate input based on the current prompt
        const currentPrompt = inputPrompts[currentInputIndex];
        const validationError = validateInput(value, currentPrompt);
        
        if (validationError) {
            console.log('❌ Input validation failed:', validationError);
            showInputError(inputField, validationError);
            return;
        }
        
        pendingInputs.push(value);
        currentInputIndex++;
        
        console.log('✅ Input added. New index:', currentInputIndex);
        console.log('Updated pending inputs:', pendingInputs);
        
        if (currentInputIndex < inputPrompts.length) {
            console.log('🔄 More inputs needed, showing next prompt');
            console.log('Next prompt will be:', inputPrompts[currentInputIndex]);
            // Show next prompt
            showInteractiveInputPrompt();
        } else {
            console.log('🎉 All inputs collected! Running code...');
            console.log('Final pending inputs:', pendingInputs);
            // All inputs collected, run the code
            const combinedInput = pendingInputs.join('\n');
            console.log('Combined input:', combinedInput);
            document.getElementById('input').value = combinedInput;
            runCodeWithInput(combinedInput);
        }
    } else {
        console.log('❌ Empty input, showing error');
        // Show error for empty input
        showInputError(inputField, 'Input cannot be empty');
    }
}

// Validate input based on prompt type
function validateInput(value, prompt) {
    // Check if this is a quantity/number prompt
    if (prompt.toLowerCase().includes('quantity') || 
        prompt.toLowerCase().includes('number') || 
        prompt.toLowerCase().includes('age') || 
        prompt.toLowerCase().includes('count')) {
        
        // Check if it's a valid integer
        if (!/^\d+$/.test(value)) {
            return 'Please enter a valid number (digits only)';
        }
        
        // Check if it's not too large
        const num = parseInt(value);
        if (num > 999999) {
            return 'Number is too large. Please enter a smaller number';
        }
        
        if (num < 0) {
            return 'Please enter a positive number';
        }
    }
    
    // Check if this is a name/string prompt
    if (prompt.toLowerCase().includes('name') || 
        prompt.toLowerCase().includes('product')) {
        
        // Check if it's not too long
        if (value.length > 50) {
            return 'Name is too long. Please enter a shorter name';
        }
        
        // Check if it contains only valid characters
        if (!/^[a-zA-Z0-9\s\-_]+$/.test(value)) {
            return 'Name contains invalid characters. Use only letters, numbers, spaces, hyphens, and underscores';
        }
    }
    
    return null; // No validation error
}

// Show input error with visual feedback
function showInputError(inputField, errorMessage) {
    // Add error styling
    inputField.style.borderColor = '#ff4444';
    inputField.style.backgroundColor = '#fff5f5';
    
    // Show error message
    const errorDiv = document.createElement('div');
    errorDiv.className = 'input-error-message';
    errorDiv.textContent = errorMessage;
    errorDiv.style.color = '#ff4444';
    errorDiv.style.fontSize = '0.9rem';
    errorDiv.style.marginTop = '0.5rem';
    errorDiv.style.fontWeight = '500';
    
    // Remove any existing error message
    const existingError = inputField.parentNode.querySelector('.input-error-message');
    if (existingError) {
        existingError.remove();
    }
    
    // Add new error message
    inputField.parentNode.appendChild(errorDiv);
    
    // Focus on input field
    inputField.focus();
    
    // Clear error after 3 seconds
    setTimeout(() => {
        inputField.style.borderColor = '';
        inputField.style.backgroundColor = '';
        if (errorDiv.parentNode) {
            errorDiv.remove();
        }
    }, 3000);
}

function runCodeWithInput(input) {
    console.log('🚀 runCodeWithInput called with input:', input);
    
    // Reset interactive mode
    interactiveInputMode = false;
    currentInputIndex = 0;
    inputPrompts = [];
    pendingInputs = [];
    
    console.log('✅ Interactive mode reset');
    
    // Clear interactive input display
    const inputContainer = document.getElementById('input-container');
    inputContainer.innerHTML = '';
    console.log('✅ Interactive input display cleared');
    
    // Set the input and run code directly without the interactive check
    document.getElementById('input').value = input;
    console.log('✅ Input set in traditional input field');
    
    // Run the code directly without going through the interactive check
    console.log('🎯 Calling executeCodeWithInput...');
    executeCodeWithInput(input);
}

function resetInteractiveInput() {
    interactiveInputMode = false;
    currentInputIndex = 0;
    inputPrompts = [];
    pendingInputs = [];
    
    const inputContainer = document.getElementById('input-container');
    inputContainer.innerHTML = '';
    
    // Show traditional input section again
    showTraditionalInput();
}

// Hide traditional input section when using interactive input
function hideTraditionalInput() {
    console.log('🔒 Hiding traditional input section');
    const inputSection = document.querySelector('.input-section');
    console.log('Input section found:', !!inputSection);
    
    if (inputSection) {
        inputSection.style.display = 'none';
        inputSection.style.visibility = 'hidden';
        inputSection.style.opacity = '0';
        inputSection.style.height = '0';
        inputSection.style.overflow = 'hidden';
        inputSection.classList.add('hidden');
        
        // Add class to body for CSS-based hiding
        document.body.classList.add('interactive-mode-active');
        
        // Clear the traditional input field to prevent old inputs from persisting
        const inputField = document.getElementById('input');
        if (inputField) {
            inputField.value = '';
            console.log('✅ Traditional input field cleared');
        }
        
        console.log('✅ Traditional input section hidden with multiple methods');
        
        // Double-check it's hidden
        setTimeout(() => {
            const computedStyle = window.getComputedStyle(inputSection);
            console.log('Input section display style:', computedStyle.display);
            console.log('Input section visibility:', computedStyle.visibility);
            console.log('Input section opacity:', computedStyle.opacity);
        }, 100);
    } else {
        console.log('❌ Traditional input section not found');
    }
}

// Show traditional input section
function showTraditionalInput() {
    console.log('🔓 Showing traditional input section');
    const inputSection = document.querySelector('.input-section');
    console.log('Input section found for showing:', !!inputSection);
    
    if (inputSection) {
        inputSection.style.display = 'block';
        inputSection.style.visibility = 'visible';
        inputSection.style.opacity = '1';
        inputSection.style.height = 'auto';
        inputSection.style.overflow = 'visible';
        inputSection.classList.remove('hidden');
        
        // Remove class from body
        document.body.classList.remove('interactive-mode-active');
        
        console.log('✅ Traditional input section shown');
    } else {
        console.log('❌ Traditional input section not found for showing');
    }
}

// Execute code with input (bypasses interactive input check)
async function executeCodeWithInput(input) {
    let code = editor.getValue();
    const language = document.getElementById('language').value;
    const mode = document.getElementById('mode').value;
    
    // Fix common issues with the code
    code = fixCommonCodeIssues(code, language);
    
    console.log('Executing code with input:', input);
    console.log('Code length:', code.length);
    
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
                mode
            })
        });
        
        const data = await response.json();
        
        // Debug: Log the output to see what we're getting
        console.log('Raw output from server:', data.output);
        console.log('Output type:', typeof data.output);
        console.log('Output length:', data.output ? data.output.length : 0);
        
        if (data.success) {
            // Show sequential output for interactive input
            // We need to check if this was an interactive input execution
            const wasInteractiveInput = input && input.includes('\n');
            if (wasInteractiveInput) {
                // Reconstruct the prompts and inputs for sequential display
                const reconstructedPrompts = [];
                const reconstructedInputs = input.split('\n');
                
                // Extract prompts from the code
                const lines = code.split('\n');
                let promptIndex = 0;
                for (let i = 0; i < lines.length; i++) {
                    const line = lines[i];
                    if (line.includes('scanf')) {
                        if (i > 0 && lines[i-1].includes('printf')) {
                            const promptMatch = lines[i-1].match(/printf\s*\(\s*"([^"]+)"[^)]*\)/);
                            if (promptMatch) {
                                reconstructedPrompts[promptIndex] = promptMatch[1].replace(/\\n/g, '').trim();
                                promptIndex++;
                            }
                        }
                    }
                }
                
                console.log('🔄 Showing sequential output for interactive input');
                console.log('Reconstructed prompts:', reconstructedPrompts);
                console.log('Reconstructed inputs:', reconstructedInputs);
                
                showSequentialOutput(data.output, reconstructedPrompts, reconstructedInputs);
            } else {
                showOutput(data.output, 'success');
            }
            
            // Auto-complete lesson/challenge if user is in one
            if (currentLessonData && currentLessonIndex >= 0) {
                const lesson = currentLessonData.lessons[currentLessonIndex];
                if (lesson && !userProgress.lessons[lesson.id]) {
                    // Check if output matches expected (basic check)
                    const expectedOutput = lesson.bcom_example.expected_output.toLowerCase();
                    const actualOutput = data.output.toLowerCase();
                    if (actualOutput.includes(expectedOutput.replace(/\n/g, ' ').trim()) || 
                        actualOutput.includes('hello') || 
                        actualOutput.includes('world')) {
                        markLessonCompleted(lesson.id);
                        showCompletionNotification('Lesson completed! 🎉');
                    }
                }
            } else if (currentLessonData && currentChallengeIndex >= 0) {
                const challenge = currentLessonData.challenges[currentChallengeIndex];
                if (challenge && !userProgress.challenges[challenge.id]) {
                    // For challenges, mark as completed if code runs successfully
                    markChallengeCompleted(challenge.id);
                    showCompletionNotification('Challenge completed! 🎉');
                }
            }
            
            // Show back to lessons button if user is in a lesson or challenge
            if (currentLessonData && (currentLessonIndex >= 0 || currentChallengeIndex >= 0)) {
                showBackToLessonsButton();
            }
        } else {
            showOutput(data.output, 'error');
            
            // Show back to lessons button even on error if user is in a lesson or challenge
            if (currentLessonData && (currentLessonIndex >= 0 || currentChallengeIndex >= 0)) {
                showBackToLessonsButton();
            }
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

// Show sequential output for interactive input
function showSequentialOutput(output, prompts, inputs) {
    const outputContainer = document.getElementById('output');
    
    let html = '<div class="sequential-output">';
    html += '<div class="output-header">';
    html += '<h4>🖥️ Program Execution</h4>';
    html += '<button class="clear-btn" onclick="clearOutput()">Clear</button>';
    html += '</div>';
    
    html += '<div class="execution-flow">';
    
    // Show each prompt and input step by step
    for (let i = 0; i < prompts.length; i++) {
        html += '<div class="execution-step">';
        html += `<div class="step-number">Step ${i + 1}</div>`;
        html += `<div class="step-prompt">${prompts[i]}</div>`;
        if (inputs[i]) {
            html += `<div class="step-input">User input: <span class="input-value">${inputs[i]}</span></div>`;
        }
        html += '</div>';
    }
    
    // Show the final output
    html += '<div class="final-output">';
    html += '<h5>📋 Final Output:</h5>';
    
    // Format the output properly
    const formattedOutput = output
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .replace(/\n/g, '\n');
    
    html += `<pre class="output-content">${formattedOutput}</pre>`;
    html += '</div>';
    
    // Add compilation error help if output contains error
    if (output.toLowerCase().includes('error') || output.toLowerCase().includes('compilation')) {
        html += '<div class="compilation-help">';
        html += '<h5>🔧 Compilation Error Help:</h5>';
        html += '<div class="error-solution">';
        
        // Check for specific error types
        if (output.toLowerCase().includes("expected ';' before")) {
            html += '<p><strong>Missing Semicolon Error!</strong></p>';
            html += '<p>You forgot to add a semicolon (;) at the end of a printf statement.</p>';
            html += '<p><strong>Fix:</strong> Add semicolons after every printf statement:</p>';
            html += '<pre class="solution-code">printf("Product Details:\\n");\nprintf("Product Name: %s\\n", product_name);\nprintf("Quantity: %d\\n", quantity);</pre>';
            html += '<p><strong>Remember:</strong> Every C statement must end with a semicolon (;)</p>';
        } else if (output.toLowerCase().includes("undeclared") || output.toLowerCase().includes("first use")) {
            html += '<p><strong>Variable Name Error!</strong></p>';
            html += '<p>You\'re using a variable name that doesn\'t match the declaration.</p>';
            html += '<p><strong>Fix:</strong> Use the exact variable names:</p>';
            html += '<pre class="solution-code">printf("Product Name: %s\\n", product_name);  // Use product_name, not name\nprintf("Quantity: %d\\n", quantity);</pre>';
        } else {
            html += '<p><strong>Your code is missing the printf statements to display the output!</strong></p>';
            html += '<p>Add these lines after the TODO comment:</p>';
            html += '<pre class="solution-code">printf("Product Details:\\n");\nprintf("Product Name: %s\\n", product_name);\nprintf("Quantity: %d\\n", quantity);</pre>';
        }
        
        html += '<p><strong>Complete working solution:</strong></p>';
        html += '<pre class="solution-code">#include &lt;stdio.h&gt;\n\nint main() {\n    char product_name[50];\n    int quantity;\n    \n    printf("Enter product name: ");\n    scanf("%s", product_name);\n    \n    printf("Enter quantity: ");\n    scanf("%d", &quantity);\n    \n    printf("Product Details:\\n");\n    printf("Product Name: %s\\n", product_name);\n    printf("Quantity: %d\\n", quantity);\n    \n    return 0;\n}</pre>';
        html += '</div>';
        html += '</div>';
    }
    
            html += '</div>'; // Close execution-flow
        html += '</div>'; // Close sequential-output
        
        outputContainer.innerHTML = html;
    }


