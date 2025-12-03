// 题库复习系统 - 主要逻辑
class QuestionBankApp {
    constructor() {
        this.questions = [];
        this.filteredQuestions = [];
        this.currentTab = 'browse';
        
        // 练习状态
        this.practiceMode = null;
        this.practiceQuestions = [];
        this.currentQuestionIndex = 0;
        this.practiceResults = [];
        
        // 用户数据（使用 localStorage 持久化）
        this.userData = {
            favorites: new Set(),
            wrongQuestions: new Set(),
            practiceHistory: [],
            statistics: {
                totalPracticed: 0,
                totalCorrect: 0,
                bySubject: {},
                byType: {}
            },
            deepseekApiKey: '', // 添加API密钥存储
            jsonFilePath: 'questions_data.json', // 默认题库文件路径
            lastPractice: null // 上次练习进度缓存
        };
        
        this.init();
    }
    
    async init() {
        this.loadUserData(); // 先加载用户数据，获取保存的JSON路径
        await this.loadQuestions();
        this.initEventListeners();
        this.renderBrowseTab();
        this.updateStatistics();
    }
    
    // 加载题目数据
    async loadQuestions() {
        try {
            const jsonPath = this.userData.jsonFilePath || 'questions_data.json';
            console.log(`正在加载题库文件：${jsonPath}`);
            const response = await fetch(jsonPath);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            this.questions = await response.json();
            this.filteredQuestions = [...this.questions];
            console.log(`✅ 成功加载 ${this.questions.length} 道题目`);
            return true;
        } catch (error) {
            console.error('加载题目失败:', error);
            alert(`加载题目数据失败：${error.message}

请检查：
1. 文件路径是否正确
2. 文件是否存在
3. JSON格式是否正确`);
            return false;
        }
    }
    
    // 加载用户数据
    loadUserData() {
        const saved = localStorage.getItem('questionBankUserData');
        if (saved) {
            const data = JSON.parse(saved);
            this.userData.favorites = new Set(data.favorites || []);
            this.userData.wrongQuestions = new Set(data.wrongQuestions || []);
            this.userData.practiceHistory = data.practiceHistory || [];
            this.userData.statistics = data.statistics || this.userData.statistics;
            this.userData.deepseekApiKey = data.deepseekApiKey || '';
            this.userData.jsonFilePath = data.jsonFilePath || 'questions_data.json';
            this.userData.lastPractice = data.lastPractice || null;
        }
    }
    
    // 保存用户数据
    saveUserData() {
        const data = {
            favorites: Array.from(this.userData.favorites),
            wrongQuestions: Array.from(this.userData.wrongQuestions),
            practiceHistory: this.userData.practiceHistory,
            statistics: this.userData.statistics,
            deepseekApiKey: this.userData.deepseekApiKey,
            jsonFilePath: this.userData.jsonFilePath,
            lastPractice: this.userData.lastPractice
        };
        localStorage.setItem('questionBankUserData', JSON.stringify(data));
    }
    
    // 初始化事件监听
    initEventListeners() {
        // 导航切换
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.target.dataset.tab;
                this.switchTab(tabName);
            });
        });
        
        // 筛选功能
        document.getElementById('filter-subject').addEventListener('change', () => this.applyFilters());
        document.getElementById('filter-type').addEventListener('change', () => this.applyFilters());
        document.getElementById('filter-difficulty').addEventListener('change', () => this.applyFilters());
        document.getElementById('filter-search').addEventListener('input', () => this.applyFilters());
        document.getElementById('reset-filter').addEventListener('click', () => this.resetFilters());
        
        // 练习模式选择
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mode = e.currentTarget.dataset.mode;
                this.selectPracticeMode(mode);
            });
        });
        
        // 自定义练习
        document.getElementById('start-custom-practice').addEventListener('click', () => this.startCustomPractice());
        
        // 练习控制
        document.getElementById('submit-answer').addEventListener('click', () => this.submitAnswer());
        document.getElementById('next-question').addEventListener('click', () => this.nextQuestion());
        document.getElementById('prev-question').addEventListener('click', () => this.prevQuestion());
        document.getElementById('exit-practice').addEventListener('click', () => this.exitPractice());
        document.getElementById('finish-practice').addEventListener('click', () => this.finishPractice());
        
        // 练习总结
        document.getElementById('review-wrong').addEventListener('click', () => this.reviewWrongAnswers());
        document.getElementById('restart-practice').addEventListener('click', () => this.restartPractice());
        
        // 错题本清空
        document.getElementById('clear-wrong').addEventListener('click', () => this.clearWrongQuestions());
        
        // API密钥配置
        document.getElementById('save-api-key').addEventListener('click', () => this.saveApiKey());
        
        // JSON路径配置
        document.getElementById('save-json-path').addEventListener('click', () => this.saveJsonPath());
        document.getElementById('reload-questions').addEventListener('click', () => this.reloadQuestions());
        
        // 填充科目选择器
        this.populateSubjectFilters();
    }
    
    // 填充科目筛选器
    populateSubjectFilters() {
        const subjects = [...new Set(this.questions.map(q => q.subject))];
        const filterSubject = document.getElementById('filter-subject');
        const practiceSubject = document.getElementById('practice-subject');
        
        subjects.forEach(subject => {
            const option1 = document.createElement('option');
            option1.value = subject;
            option1.textContent = subject;
            filterSubject.appendChild(option1);
            
            const option2 = document.createElement('option');
            option2.value = subject;
            option2.textContent = subject;
            practiceSubject.appendChild(option2);
        });
    }
    
    // 切换选项卡
    switchTab(tabName) {
        this.currentTab = tabName;
        
        // 更新导航按钮
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });
        
        // 更新内容区域
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tabName}-tab`);
        });
        
        // 渲染对应内容
        switch(tabName) {
            case 'browse':
                this.renderBrowseTab();
                break;
            case 'practice':
                this.renderPracticeTab();
                break;
            case 'favorites':
                this.renderFavoritesTab();
                break;
            case 'wrong':
                this.renderWrongTab();
                break;
            case 'stats':
                this.updateStatistics();
                break;
            case 'settings':
                this.renderSettingsTab();
                break;
        }
    }
    
    // 应用筛选
    applyFilters() {
        const subject = document.getElementById('filter-subject').value;
        const type = document.getElementById('filter-type').value;
        const difficulty = document.getElementById('filter-difficulty').value;
        const search = document.getElementById('filter-search').value.toLowerCase();
        
        this.filteredQuestions = this.questions.filter(q => {
            if (subject && q.subject !== subject) return false;
            if (type && q.type !== type) return false;
            if (difficulty && q.difficulty !== parseInt(difficulty)) return false;
            if (search && !q.question.toLowerCase().includes(search)) return false;
            return true;
        });
        
        this.renderBrowseTab();
    }
    
    // 重置筛选
    resetFilters() {
        document.getElementById('filter-subject').value = '';
        document.getElementById('filter-type').value = '';
        document.getElementById('filter-difficulty').value = '';
        document.getElementById('filter-search').value = '';
        this.applyFilters();
    }
    
    // 渲染浏览模式
    renderBrowseTab() {
        const container = document.getElementById('questions-list');
        document.getElementById('total-questions').textContent = this.questions.length;
        document.getElementById('filtered-questions').textContent = this.filteredQuestions.length;
        
        if (this.filteredQuestions.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📭</div>
                    <div class="empty-state-text">没有找到符合条件的题目</div>
                </div>
            `;
            return;
        }
        
        container.innerHTML = this.filteredQuestions.map((q, index) => 
            this.renderQuestionCard(q, index, 'browse')
        ).join('');
        
        // 绑定题目卡片事件
        this.bindQuestionCardEvents();
    }
    
    // 渲染题目卡片
    renderQuestionCard(question, index, mode = 'browse') {
        const isFavorite = this.userData.favorites.has(question.id);
        const isWrong = this.userData.wrongQuestions.has(question.id);
        const showAnswer = mode === 'browse';
        
        return `
            <div class="question-card" data-question-id="${question.id}">
                <div class="question-header">
                    <div class="question-meta">
                        <span class="tag tag-type">${question.type}</span>
                        <span class="tag tag-subject">${question.subject}</span>
                        <span class="tag tag-difficulty">${'⭐'.repeat(question.difficulty)}</span>
                        ${question.module ? `<span class="tag">${question.module}</span>` : ''}
                    </div>
                    ${mode === 'browse' ? `
                        <div class="question-actions">
                            <button class="action-btn favorite-btn ${isFavorite ? 'active' : ''}" 
                                    data-id="${question.id}" title="收藏">
                                ${isFavorite ? '⭐' : '☆'}
                            </button>
                        </div>
                    ` : ''}
                </div>
                <div class="question-content">
                    <strong>题目 ${index + 1}：</strong>${question.question}
                </div>
                ${Object.keys(question.options).length > 0 ? `
                    <div class="question-options">
                        ${Object.entries(question.options).map(([key, value]) => `
                            <div class="option-item">
                                <span class="option-label">${key}.</span>
                                <span class="option-text">${value}</span>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
                ${showAnswer ? `
                    <div class="question-answer">
                        <strong>答案：</strong>${question.answer}
                    </div>
                ` : ''}
            </div>
        `;
    }
    
    // 绑定题目卡片事件
    bindQuestionCardEvents() {
        document.querySelectorAll('.favorite-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = parseInt(e.target.dataset.id);
                this.toggleFavorite(id);
            });
        });
    }
    
    // 切换收藏
    toggleFavorite(questionId) {
        if (this.userData.favorites.has(questionId)) {
            this.userData.favorites.delete(questionId);
        } else {
            this.userData.favorites.add(questionId);
        }
        this.saveUserData();
        this.renderBrowseTab();
    }
    
    // 渲染收藏标签页
    renderFavoritesTab() {
        const container = document.getElementById('favorites-list');
        const favoriteQuestions = this.questions.filter(q => this.userData.favorites.has(q.id));
        
        if (favoriteQuestions.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">⭐</div>
                    <div class="empty-state-text">还没有收藏任何题目</div>
                </div>
            `;
            return;
        }
        
        container.innerHTML = favoriteQuestions.map((q, index) => 
            this.renderQuestionCard(q, index, 'browse')
        ).join('');
        
        this.bindQuestionCardEvents();
    }
    
    // 渲染错题本
    renderWrongTab() {
        const container = document.getElementById('wrong-list');
        const wrongQuestions = this.questions.filter(q => this.userData.wrongQuestions.has(q.id));
        
        if (wrongQuestions.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">✅</div>
                    <div class="empty-state-text">错题本是空的，继续加油！</div>
                </div>
            `;
            return;
        }
        
        container.innerHTML = wrongQuestions.map((q, index) => 
            this.renderQuestionCard(q, index, 'browse')
        ).join('');
        
        this.bindQuestionCardEvents();
    }
    
    // 清空错题本
    clearWrongQuestions() {
        if (confirm('确定要清空错题本吗？')) {
            this.userData.wrongQuestions.clear();
            this.saveUserData();
            this.renderWrongTab();
        }
    }
    
    // 保存API密钥
    saveApiKey() {
        const apiKeyInput = document.getElementById('deepseek-api-key');
        const statusMsg = document.getElementById('api-key-status');
        
        if (!apiKeyInput) return;
        
        const apiKey = apiKeyInput.value.trim();
        
        if (!apiKey) {
            statusMsg.textContent = '请输入API密钥';
            statusMsg.className = 'api-status error';
            return;
        }
        
        this.userData.deepseekApiKey = apiKey;
        this.saveUserData();
        
        statusMsg.textContent = '✓ API密钥已保存';
        statusMsg.className = 'api-status success';
        
        setTimeout(() => {
            statusMsg.textContent = '';
        }, 3000);
    }
    
    // 渲染练习标签页
    renderPracticeTab() {
        document.querySelector('.practice-mode-select').style.display = 'block';
        document.getElementById('custom-practice-settings').style.display = 'none';
        document.getElementById('practice-area').style.display = 'none';
        document.getElementById('practice-summary').style.display = 'none';
    }
    
    // 选择练习模式
    selectPracticeMode(mode) {
        // 检查是否有上次未完成的练习
        if (this.userData.lastPractice && this.userData.lastPractice.mode === mode) {
            this.showContinueDialog(mode);
        } else {
            this.practiceMode = mode;
            
            if (mode === 'custom') {
                document.querySelector('.practice-mode-select').style.display = 'none';
                document.getElementById('custom-practice-settings').style.display = 'block';
            } else {
                this.startPractice(mode);
            }
        }
    }
    
    // 开始自定义练习
    startCustomPractice() {
        const subject = document.getElementById('practice-subject').value;
        const type = document.getElementById('practice-type').value;
        const count = parseInt(document.getElementById('practice-count').value);
        
        let questions = [...this.questions];
        
        if (subject) {
            questions = questions.filter(q => q.subject === subject);
        }
        if (type) {
            questions = questions.filter(q => q.type === type);
        }
        
        if (questions.length === 0) {
            alert('没有符合条件的题目');
            return;
        }
        
        // 随机打乱并取指定数量
        questions = this.shuffleArray(questions).slice(0, Math.min(count, questions.length));
        
        this.startPractice('custom', questions);
    }
    
    // 开始练习
    startPractice(mode, customQuestions = null, resumeData = null) {
        this.practiceMode = mode;
        
        if (resumeData) {
            // 恢复上次练习
            this.practiceQuestions = resumeData.questions;
            this.currentQuestionIndex = resumeData.currentIndex;
            this.practiceResults = resumeData.results;
        } else {
            // 开始新的练习
            this.currentQuestionIndex = 0;
            this.practiceResults = [];
            
            // 准备练习题目
            if (customQuestions) {
                this.practiceQuestions = customQuestions;
            } else if (mode === 'sequential') {
                this.practiceQuestions = [...this.questions];
            } else if (mode === 'random') {
                this.practiceQuestions = this.shuffleArray([...this.questions]);
            }
        }
        
        // 保存练习进度
        this.savePracticeProgress();
        
        // 隐藏模式选择，显示练习区域
        document.querySelector('.practice-mode-select').style.display = 'none';
        document.getElementById('custom-practice-settings').style.display = 'none';
        document.getElementById('practice-area').style.display = 'block';
        
        // 隐藏头部菜单栏，让用户专注答题
        document.querySelector('.header').style.display = 'none';
        
        // 设置练习标签
        const modeLabels = {
            'sequential': '顺序练习',
            'random': '随机练习',
            'custom': '自定义练习'
        };
        document.getElementById('practice-mode-label').textContent = modeLabels[mode];
        document.getElementById('total-practice-questions').textContent = this.practiceQuestions.length;
        
        // 更新统计信息（如果是恢复练习）
        if (resumeData) {
            this.updatePracticeStats();
        }
        
        // 显示当前题
        this.showPracticeQuestion();
    }
    
    // 显示练习题目
    showPracticeQuestion() {
        const question = this.practiceQuestions[this.currentQuestionIndex];
        const container = document.getElementById('practice-question-content');
        
        // 更新题号
        document.getElementById('current-question-num').textContent = this.currentQuestionIndex + 1;
        
        // 渲染题目
        container.innerHTML = `
            <div class="question-header">
                <div class="question-meta">
                    <span class="tag tag-type">${question.type}</span>
                    <span class="tag tag-subject">${question.subject}</span>
                    <span class="tag tag-difficulty">${'⭐'.repeat(question.difficulty)}</span>
                </div>
            </div>
            <div class="question-content">
                <strong>题目：</strong>${question.question}
            </div>
            ${this.renderPracticeOptions(question)}
        `;
        
        // 更新按钮状态
        document.getElementById('prev-question').disabled = this.currentQuestionIndex === 0;
        document.getElementById('submit-answer').style.display = 'inline-block';
        document.getElementById('submit-answer').disabled = true;
        document.getElementById('next-question').style.display = 'none';
        document.getElementById('finish-practice').style.display = 'none';
        document.getElementById('answer-feedback').style.display = 'none';
        
        // 绑定选项事件
        this.bindPracticeOptionEvents(question);
    }
    
    // 渲染练习选项
    renderPracticeOptions(question) {
        if (Object.keys(question.options).length === 0) {
            // 判断题
            return `
                <div class="question-options">
                    <div class="option-item" data-option="正确">
                        <input type="radio" name="answer" value="正确" class="option-radio">
                        <span class="option-label">✓</span>
                        <span class="option-text">正确</span>
                    </div>
                    <div class="option-item" data-option="错误">
                        <input type="radio" name="answer" value="错误" class="option-radio">
                        <span class="option-label">✗</span>
                        <span class="option-text">错误</span>
                    </div>
                </div>
            `;
        }
        
        const inputType = question.type === '多选题' ? 'checkbox' : 'radio';
        const inputClass = question.type === '多选题' ? 'option-checkbox' : 'option-radio';
        
        return `
            <div class="question-options">
                ${Object.entries(question.options).map(([key, value]) => `
                    <div class="option-item" data-option="${key}">
                        <input type="${inputType}" name="answer" value="${key}" class="${inputClass}">
                        <span class="option-label">${key}.</span>
                        <span class="option-text">${value}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    // 绑定练习选项事件
    bindPracticeOptionEvents(question) {
        // 只选择当前题目容器中的选项
        const practiceContent = document.getElementById('practice-question-content');
        if (!practiceContent) {
            console.error('未找到练习题目容器');
            return;
        }
        
        const options = practiceContent.querySelectorAll('.option-item');
        const inputs = practiceContent.querySelectorAll('input[name="answer"]');
        
        options.forEach(option => {
            option.addEventListener('click', (e) => {
                if (e.target.tagName !== 'INPUT') {
                    const input = option.querySelector('input');
                    if (question.type === '多选题') {
                        input.checked = !input.checked;
                    } else {
                        // 单选题：先清除所有选中状态，再选中当前项
                        inputs.forEach(i => i.checked = false);
                        input.checked = true;
                    }
                    // 触发change事件以确保更新
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
        });
        
        inputs.forEach(input => {
            input.addEventListener('change', () => {
                this.updateOptionStyles();
                this.checkSubmitButton();
            });
            
            // 添加click事件，确保直接点击单选框也能触发更新
            input.addEventListener('click', () => {
                // 使用setTimeout确保在浏览器默认行为之后执行
                setTimeout(() => {
                    this.updateOptionStyles();
                    this.checkSubmitButton();
                }, 0);
            });
        });
    }
    
    // 更新选项样式
    updateOptionStyles() {
        // 只选择当前题目的选项，而不是所有页面上的选项
        const practiceContent = document.getElementById('practice-question-content');
        if (!practiceContent) {
            console.error('未找到练习题目容器');
            return;
        }
        
        practiceContent.querySelectorAll('.option-item').forEach(item => {
            const input = item.querySelector('input');
            if (input) {
                item.classList.toggle('selected', input.checked);
            }
        });
    }
    
    // 检查提交按钮状态
    checkSubmitButton() {
        const checked = document.querySelectorAll('input[name="answer"]:checked');
        const submitBtn = document.getElementById('submit-answer');
        
        if (submitBtn) {
            const shouldDisable = checked.length === 0;
            submitBtn.disabled = shouldDisable;
            console.log('提交按钮状态更新:', shouldDisable ? '禁用' : '启用', '(已选择:', checked.length, '个选项)');
        } else {
            console.error('未找到提交按钮元素!');
        }
    }
    
    // 提交答案
    submitAnswer() {
        const question = this.practiceQuestions[this.currentQuestionIndex];
        const checked = Array.from(document.querySelectorAll('input[name="answer"]:checked'));
        const userAnswer = checked.map(input => input.value).sort().join('');
        
        // 判断题的答案处理
        let correctAnswer = question.answer;
        if (Object.keys(question.options).length === 0) {
            // 判断题：答案可能是"正确"、"错误"或其他格式
            const answerMap = {
                '正确': ['正确', '对', 'T', 'TRUE', '√'],
                '错误': ['错误', '错', 'F', 'FALSE', '×']
            };
            
            for (const [key, values] of Object.entries(answerMap)) {
                if (values.some(v => correctAnswer.toUpperCase().includes(v.toUpperCase()))) {
                    correctAnswer = key;
                    break;
                }
            }
        }
        
        const isCorrect = userAnswer === correctAnswer;
        
        // 记录结果
        this.practiceResults.push({
            questionId: question.id,
            userAnswer,
            correctAnswer,
            isCorrect
        });
        
        // 更新统计
        this.updatePracticeStats();
        
        // 保存练习进度
        this.savePracticeProgress();
        
        // 如果答错，加入错题本
        if (!isCorrect) {
            this.userData.wrongQuestions.add(question.id);
            this.saveUserData();
        }
        
        // 显示反馈
        this.showAnswerFeedback(question, userAnswer, correctAnswer, isCorrect);
        
        // 更新按钮
        document.getElementById('submit-answer').style.display = 'none';
        
        if (this.currentQuestionIndex < this.practiceQuestions.length - 1) {
            document.getElementById('next-question').style.display = 'inline-block';
        } else {
            document.getElementById('finish-practice').style.display = 'inline-block';
        }
        
        // 高亮正确/错误答案
        this.highlightAnswers(correctAnswer, isCorrect);
    }
    
    // 显示答案反馈
    showAnswerFeedback(question, userAnswer, correctAnswer, isCorrect) {
        const feedback = document.getElementById('answer-feedback');
        feedback.className = 'answer-feedback ' + (isCorrect ? 'correct' : 'wrong');
        
        // 只显示答案选项字母，不显示内容
        // 判断题特殊处理：显示"对"或"错"，而不是字母
        let answerText = correctAnswer;
        if (question.type === '判断题') {
            // 判断题：将答案转换为中文
            if (correctAnswer === '正确' || correctAnswer.toUpperCase().includes('T') || correctAnswer.includes('对') || correctAnswer === 'A') {
                answerText = '对';
            } else if (correctAnswer === '错误' || correctAnswer.toUpperCase().includes('F') || correctAnswer.includes('错') || correctAnswer === 'B') {
                answerText = '错';
            }
        }
        
        const hasApiKey = this.userData.deepseekApiKey && this.userData.deepseekApiKey.trim() !== '';
        
        feedback.innerHTML = `
            <div class="feedback-title">
                ${isCorrect ? '✓ 回答正确！' : '✗ 回答错误'}
            </div>
            <div class="feedback-answer">
                <strong>正确答案：</strong>${answerText}
            </div>
            ${hasApiKey ? `
                <div class="ai-analysis-section">
                    <button id="get-ai-analysis" class="btn btn-ai">
                        <span class="ai-icon">🤖</span> 获取AI智能解析
                    </button>
                    <div id="ai-analysis-content" class="ai-analysis-content" style="display: none;"></div>
                </div>
            ` : ''}
        `;
        feedback.style.display = 'block';
        
        // 自动滚动到答案反馈区域，确保答案在首屏显示
        setTimeout(() => {
            feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 100);
        
        // 绑定AI解析按钮
        if (hasApiKey) {
            const aiBtn = document.getElementById('get-ai-analysis');
            if (aiBtn) {
                aiBtn.addEventListener('click', () => this.getAIAnalysis(question, correctAnswer));
            }
        }
    }
    
    // 高亮答案
    highlightAnswers(correctAnswer, isCorrect) {
        document.querySelectorAll('.option-item').forEach(item => {
            const input = item.querySelector('input');
            const value = input.value;
            
            if (correctAnswer.includes(value)) {
                item.classList.add('correct');
            } else if (input.checked) {
                item.classList.add('wrong');
            }
            
            input.disabled = true;
        });
    }
    
    // 更新练习统计
    updatePracticeStats() {
        const correct = this.practiceResults.filter(r => r.isCorrect).length;
        const wrong = this.practiceResults.length - correct;
        const accuracy = this.practiceResults.length > 0 
            ? ((correct / this.practiceResults.length) * 100).toFixed(1) 
            : 0;
        
        document.getElementById('correct-count').textContent = correct;
        document.getElementById('wrong-count').textContent = wrong;
        document.getElementById('accuracy-rate').textContent = accuracy + '%';
    }
    
    // 下一题
    nextQuestion() {
        if (this.currentQuestionIndex < this.practiceQuestions.length - 1) {
            this.currentQuestionIndex++;
            this.savePracticeProgress(); // 保存进度
            this.showPracticeQuestion();
        }
    }
    
    // 上一题
    prevQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.savePracticeProgress(); // 保存进度
            this.showPracticeQuestion();
        }
    }
    
    // 完成练习
    finishPractice() {
        // 清除练习进度缓存
        this.clearPracticeProgress();
        
        // 保存练习记录
        const summary = {
            date: new Date().toISOString(),
            mode: this.practiceMode,
            total: this.practiceResults.length,
            correct: this.practiceResults.filter(r => r.isCorrect).length,
            accuracy: ((this.practiceResults.filter(r => r.isCorrect).length / this.practiceResults.length) * 100).toFixed(1)
        };
        
        this.userData.practiceHistory.push(summary);
        
        // 更新统计数据
        this.userData.statistics.totalPracticed += this.practiceResults.length;
        this.userData.statistics.totalCorrect += this.practiceResults.filter(r => r.isCorrect).length;
        
        // 按科目和题型统计
        this.practiceResults.forEach((result, index) => {
            const question = this.practiceQuestions[index];
            
            if (!this.userData.statistics.bySubject[question.subject]) {
                this.userData.statistics.bySubject[question.subject] = { total: 0, correct: 0 };
            }
            this.userData.statistics.bySubject[question.subject].total++;
            if (result.isCorrect) {
                this.userData.statistics.bySubject[question.subject].correct++;
            }
            
            if (!this.userData.statistics.byType[question.type]) {
                this.userData.statistics.byType[question.type] = { total: 0, correct: 0 };
            }
            this.userData.statistics.byType[question.type].total++;
            if (result.isCorrect) {
                this.userData.statistics.byType[question.type].correct++;
            }
        });
        
        this.saveUserData();
        
        // 显示总结
        this.showPracticeSummary(summary);
    }
    
    // 显示练习总结
    showPracticeSummary(summary) {
        document.getElementById('practice-area').style.display = 'none';
        document.getElementById('practice-summary').style.display = 'block';
        
        // 显示头部菜单栏
        document.querySelector('.header').style.display = 'block';
        
        document.getElementById('summary-total').textContent = summary.total;
        document.getElementById('summary-correct').textContent = summary.correct;
        document.getElementById('summary-wrong').textContent = summary.total - summary.correct;
        document.getElementById('summary-accuracy').textContent = summary.accuracy + '%';
    }
    
    // 复习错题
    reviewWrongAnswers() {
        const wrongQuestions = this.practiceResults
            .filter(r => !r.isCorrect)
            .map(r => this.practiceQuestions.find(q => q.id === r.questionId));
        
        if (wrongQuestions.length === 0) {
            alert('没有错题需要复习');
            return;
        }
        
        this.startPractice('custom', wrongQuestions);
    }
    
    // 重新开始
    restartPractice() {
        this.renderPracticeTab();
    }
    
    // 退出练习
    exitPractice() {
        if (confirm('确定要退出练习吗？当前进度已保存，下次可以继续。')) {
            // 显示头部菜单栏
            document.querySelector('.header').style.display = 'block';
            this.renderPracticeTab();
        }
    }
    
    // 更新统计信息
    updateStatistics() {
        // 总体统计
        document.getElementById('stat-total-practiced').textContent = this.userData.statistics.totalPracticed;
        document.getElementById('stat-total-correct').textContent = this.userData.statistics.totalCorrect;
        
        const overallAccuracy = this.userData.statistics.totalPracticed > 0
            ? ((this.userData.statistics.totalCorrect / this.userData.statistics.totalPracticed) * 100).toFixed(1)
            : 0;
        document.getElementById('stat-overall-accuracy').textContent = overallAccuracy + '%';
        
        document.getElementById('stat-favorites-count').textContent = this.userData.favorites.size;
        document.getElementById('stat-wrong-count').textContent = this.userData.wrongQuestions.size;
        
        // 科目统计
        this.renderSubjectStats();
        
        // 题型统计
        this.renderTypeStats();
    }
    
    // 渲染科目统计
    renderSubjectStats() {
        const container = document.getElementById('subject-stats');
        const stats = this.userData.statistics.bySubject;
        
        if (Object.keys(stats).length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #999;">暂无数据</p>';
            return;
        }
        
        container.innerHTML = Object.entries(stats).map(([subject, data]) => {
            const accuracy = data.total > 0 ? ((data.correct / data.total) * 100).toFixed(1) : 0;
            return `
                <div class="stat-bar">
                    <span class="stat-bar-label">${subject}</span>
                    <div class="stat-bar-container">
                        <div class="stat-bar-fill" style="width: ${accuracy}%">
                            <span class="stat-bar-text">${accuracy}% (${data.correct}/${data.total})</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    // 渲染题型统计
    renderTypeStats() {
        const container = document.getElementById('type-stats');
        const stats = this.userData.statistics.byType;
        
        if (Object.keys(stats).length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #999;">暂无数据</p>';
            return;
        }
        
        container.innerHTML = Object.entries(stats).map(([type, data]) => {
            const accuracy = data.total > 0 ? ((data.correct / data.total) * 100).toFixed(1) : 0;
            return `
                <div class="stat-bar">
                    <span class="stat-bar-label">${type}</span>
                    <div class="stat-bar-container">
                        <div class="stat-bar-fill" style="width: ${accuracy}%">
                            <span class="stat-bar-text">${accuracy}% (${data.correct}/${data.total})</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    // 工具函数：数组打乱
    shuffleArray(array) {
        const result = [...array];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }
    
    // 渲染设置标签页
    renderSettingsTab() {
        // 加载API密钥到输入框
        const apiKeyInput = document.getElementById('deepseek-api-key');
        if (apiKeyInput && this.userData.deepseekApiKey) {
            apiKeyInput.value = this.userData.deepseekApiKey;
        }
        
        // 加载JSON路径到输入框
        const jsonPathInput = document.getElementById('json-file-path');
        if (jsonPathInput) {
            jsonPathInput.value = this.userData.jsonFilePath || 'questions_data.json';
        }
    }
    
    // 获取AI智能解析
    async getAIAnalysis(question, correctAnswer) {
        const aiBtn = document.getElementById('get-ai-analysis');
        const aiContent = document.getElementById('ai-analysis-content');
        
        if (!aiBtn || !aiContent) return;
        
        // 禁用按钮，显示加载状态
        aiBtn.disabled = true;
        aiBtn.innerHTML = '<span class="ai-icon">⏳</span> AI解析中...';
        aiContent.style.display = 'block';
        aiContent.innerHTML = '<div class="ai-loading">正在请求AI解析，请稍候...</div>';
        
        try {
            // 构建题目信息
            let questionText = question.question;
            if (Object.keys(question.options).length > 0) {
                questionText += '\n选项：\n';
                Object.entries(question.options).forEach(([key, value]) => {
                    questionText += `${key}. ${value}\n`;
                });
            }
            questionText += `\n正确答案：${correctAnswer}`;
            
            // 调用DeepSeek API
            const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.userData.deepseekApiKey}`
                },
                body: JSON.stringify({
                    model: 'deepseek-chat',
                    messages: [
                        {
                            role: 'system',
                            content: '你是一位专业的金融考试辅导老师，擅长解析中国邮储银行柜员岗位考试题目。请为学生提供清晰的答案解析。回答要简洁明了，易于理解。'
                        },
                        {
                            role: 'user',
                            content: `请解析以下题目：\n\n${questionText}`
                        }
                    ],
                    temperature: 0.7,
                    max_tokens: 1500
                })
            });
            
            if (!response.ok) {
                throw new Error(`API请求失败: ${response.status} ${response.statusText}`);
            }
            
            const data = await response.json();
            const analysis = data.choices[0].message.content;
            
            // 显示AI解析结果
            aiContent.innerHTML = `
                <div class="ai-analysis-result">
                    <div class="ai-analysis-header">🤖 AI智能解析</div>
                    <div class="ai-analysis-text">${analysis.replace(/\n/g, '<br>')}</div>
                </div>
            `;
            
            aiBtn.innerHTML = '<span class="ai-icon">✓</span> 解析完成';
            
        } catch (error) {
            console.error('AI解析错误:', error);
            aiContent.innerHTML = `
                <div class="ai-error">
                    <strong>⚠️ 获取AI解析失败</strong><br>
                    <span>错误信息：${error.message}</span><br>
                    <span>请检查API密钥是否正确，或稍后重试。</span>
                </div>
            `;
            aiBtn.disabled = false;
            aiBtn.innerHTML = '<span class="ai-icon">🤖</span> 重新获取解析';
        }
    }
    
    // 保存JSON文件路径
    saveJsonPath() {
        const jsonPathInput = document.getElementById('json-file-path');
        const statusMsg = document.getElementById('json-path-status');
        
        if (!jsonPathInput) return;
        
        const jsonPath = jsonPathInput.value.trim();
        
        if (!jsonPath) {
            statusMsg.textContent = '请输入JSON文件路径';
            statusMsg.className = 'api-status error';
            return;
        }
        
        this.userData.jsonFilePath = jsonPath;
        this.saveUserData();
        
        statusMsg.textContent = '✓ 路径已保存，请点击"重新加载"按钮生效';
        statusMsg.className = 'api-status success';
        
        setTimeout(() => {
            statusMsg.textContent = '';
        }, 5000);
    }
    
    // 重新加载题库
    async reloadQuestions() {
        const statusMsg = document.getElementById('json-path-status');
        const reloadBtn = document.getElementById('reload-questions');
        
        // 显示加载中状态
        statusMsg.textContent = '🔄 正在重新加载题库...';
        statusMsg.className = 'api-status';
        reloadBtn.disabled = true;
        
        const success = await this.loadQuestions();
        
        if (success) {
            // 重新初始化相关数据
            this.filteredQuestions = [...this.questions];
            this.populateSubjectFilters();
            
            // 如果当前在浏览模式，刷新显示
            if (this.currentTab === 'browse') {
                this.renderBrowseTab();
            }
            
            statusMsg.textContent = `✅ 加载成功！共 ${this.questions.length} 道题目`;
            statusMsg.className = 'api-status success';
        } else {
            statusMsg.textContent = '❌ 加载失败，请检查路径和文件';
            statusMsg.className = 'api-status error';
        }
        
        reloadBtn.disabled = false;
        
        setTimeout(() => {
            statusMsg.textContent = '';
        }, 5000);
    }
    
    // 保存练习进度
    savePracticeProgress() {
        if (!this.practiceQuestions || this.practiceQuestions.length === 0) return;
        
        this.userData.lastPractice = {
            mode: this.practiceMode,
            questions: this.practiceQuestions,
            currentIndex: this.currentQuestionIndex,
            results: this.practiceResults,
            timestamp: Date.now()
        };
        this.saveUserData();
    }
    
    // 清除练习进度
    clearPracticeProgress() {
        this.userData.lastPractice = null;
        this.saveUserData();
    }
    
    // 显示继续练习对话框
    showContinueDialog(mode) {
        const lastPractice = this.userData.lastPractice;
        const progress = lastPractice.currentIndex + 1;
        const total = lastPractice.questions.length;
        const correctCount = lastPractice.results.filter(r => r.isCorrect).length;
        const answeredCount = lastPractice.results.length;
        
        const modeLabels = {
            'sequential': '顺序练习',
            'random': '随机练习',
            'custom': '自定义练习'
        };
        
        const message = `检测到您有未完成的${modeLabels[mode]}

进度：第 ${progress} / ${total} 题
已答：${answeredCount} 题，正确 ${correctCount} 题

是否继续上次的练习？`;
        
        if (confirm(message)) {
            // 继续练习
            this.startPractice(mode, null, lastPractice);
        } else {
            // 重新开始
            this.clearPracticeProgress();
            this.practiceMode = mode;
            
            if (mode === 'custom') {
                document.querySelector('.practice-mode-select').style.display = 'none';
                document.getElementById('custom-practice-settings').style.display = 'block';
            } else {
                this.startPractice(mode);
            }
        }
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new QuestionBankApp();
});
