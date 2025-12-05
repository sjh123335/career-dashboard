// 主应用类
class CareerDashboard {
    constructor() {
        this.dataManager = new DataManager();
        this.chartManager = new ChartManager(this.dataManager);
        this.selectedMajorsSet = new Set();
        this.initEventListeners = this.initEventListeners.bind(this);
        this.renderMajorOptions = this.renderMajorOptions.bind(this);
        this.updateUI = this.updateUI.bind(this);
    }

    // 初始化应用
    async init() {
        try {
            // 初始化数据
            await this.dataManager.initializeData();
            
            // 初始化图表
            this.chartManager.initCharts();
            
            // 初始化UI
            this.renderMajorOptions();
            this.renderIndicatorList();
            this.renderSelectedMajors();
            this.updateKeyMetrics();
            this.updateCareerPaths();
            
            // 初始化事件监听
            this.initEventListeners();
            
            // 更新图表
            this.chartManager.updateCharts();
            
            console.log('仪表盘初始化完成');
        } catch (error) {
            console.error('初始化失败:', error);
        }
    }

    // 初始化事件监听
    initEventListeners() {
        // 学院筛选
        document.getElementById('collegeFilter').addEventListener('change', (e) => {
            this.dataManager.setCollege(e.target.value);
            this.renderMajorOptions();
            this.chartManager.updateCharts();
            this.updateUI();
        });

        // 年份筛选
        const yearRange = document.getElementById('yearRange');
        const yearDisplay = document.getElementById('yearDisplay');
        
        yearRange.addEventListener('input', (e) => {
            const year = parseInt(e.target.value);
            yearDisplay.textContent = year;
            this.dataManager.setYear(year);
            this.chartManager.updateCharts();
            this.updateKeyMetrics();
            this.updateCareerPaths();
        });

        // 专业筛选
        document.getElementById('majorFilter').addEventListener('change', (e) => {
            const selectedOptions = Array.from(e.target.selectedOptions).map(opt => opt.value);
            this.dataManager.selectedMajors = new Set(selectedOptions);
            this.chartManager.updateCharts();
            this.renderSelectedMajors();
            this.updateKeyMetrics();
            this.updateCareerPaths();
        });

        // 添加专业按钮
        document.getElementById('addMajorBtn').addEventListener('click', () => {
            this.showAddMajorModal();
        });

        // 重置按钮
        document.getElementById('resetBtn').addEventListener('click', () => {
            this.resetFilters();
        });

        // 导出按钮
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportDashboard();
        });

        // 应用指标选择
        document.getElementById('applyIndicators').addEventListener('click', () => {
            this.applyIndicatorSelection();
        });

        // 专业搜索
        document.getElementById('majorSearch').addEventListener('input', (e) => {
            this.filterMajorCards(e.target.value);
        });

        // 清空搜索
        document.getElementById('clearSearch').addEventListener('click', () => {
            document.getElementById('majorSearch').value = '';
            this.filterMajorCards('');
        });

        // 确认添加专业
        document.getElementById('confirmAddMajors').addEventListener('click', () => {
            this.confirmAddMajors();
        });

        // 窗口大小变化时调整图表
        window.addEventListener('resize', () => {
            this.chartManager.resizeCharts();
        });
    }

    // 渲染专业选项
    renderMajorOptions() {
        const majorFilter = document.getElementById('majorFilter');
        const filteredMajors = this.dataManager.getFilteredMajors();
        
        // 清空现有选项
        majorFilter.innerHTML = '';
        
        // 添加选项
        filteredMajors.forEach(major => {
            const option = document.createElement('option');
            option.value = major.id;
            option.textContent = major.name;
            option.selected = this.dataManager.selectedMajors.has(major.id);
            majorFilter.appendChild(option);
        });
    }

    // 渲染指标列表
    renderIndicatorList() {
        const indicatorList = document.getElementById('indicatorList');
        const indicators = this.dataManager.getAllIndicators();
        
        indicatorList.innerHTML = '';
        
        indicators.forEach(indicator => {
            const isChecked = this.dataManager.selectedIndicators.has(indicator.id);
            
            const div = document.createElement('div');
            div.className = 'form-check mb-2';
            div.innerHTML = `
                <input class="form-check-input" type="checkbox" 
                       id="indicator-${indicator.id}" 
                       value="${indicator.id}"
                       ${isChecked ? 'checked' : ''}>
                <label class="form-check-label" for="indicator-${indicator.id}">
                    <strong>${indicator.name}</strong>
                    <small class="d-block text-muted">${indicator.description}</small>
                </label>
            `;
            indicatorList.appendChild(div);
        });
    }

    // 渲染已选专业
    renderSelectedMajors() {
        const selectedList = document.getElementById('selectedList');
        const selectedMajors = this.dataManager.getSelectedMajorsData();
        
        selectedList.innerHTML = '';
        
        selectedMajors.forEach(major => {
            const badge = document.createElement('div');
            badge.className = 'd-flex align-items-center justify-content-between p-2 mb-2 bg-light rounded fade-in';
            badge.innerHTML = `
                <div>
                    <span class="badge me-2" style="background-color: ${major.color}">&nbsp;</span>
                    <span>${major.name}</span>
                </div>
                <button class="btn btn-sm btn-outline-danger remove-major" data-id="${major.id}">
                    <i class="fas fa-times"></i>
                </button>
            `;
            selectedList.appendChild(badge);
        });
        
        // 添加移除事件
        document.querySelectorAll('.remove-major').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const majorId = e.target.closest('button').dataset.id;
                this.removeMajor(majorId);
            });
        });
    }

    // 移除专业
    removeMajor(majorId) {
        this.dataManager.selectedMajors.delete(majorId);
        
        // 更新专业选择框
        const majorFilter = document.getElementById('majorFilter');
        Array.from(majorFilter.options).forEach(option => {
            if (option.value === majorId) {
                option.selected = false;
            }
        });
        
        // 更新UI
        this.chartManager.updateCharts();
        this.renderSelectedMajors();
        this.updateKeyMetrics();
        this.updateCareerPaths();
    }

    // 更新关键指标
    updateKeyMetrics() {
        const keyMetricsDiv = document.getElementById('keyMetrics');
        const metrics = this.dataManager.getKeyMetricsData();
        
        if (metrics.length === 0) {
            keyMetricsDiv.innerHTML = '<p class="text-muted text-center">请选择至少一个专业</p>';
            return;
        }
        
        keyMetricsDiv.innerHTML = '';
        
        metrics.forEach(metric => {
            const card = document.createElement('div');
            card.className = 'metric-card fade-in';
            card.style.background = `linear-gradient(135deg, ${this.getRandomColor()} 0%, ${this.getRandomColor(0.8)} 100%)`;
            
            card.innerHTML = `
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <div class="metric-value">${metric.value}${metric.unit}</div>
                        <div class="metric-label">${metric.label}</div>
                    </div>
                    <i class="${metric.icon} fa-2x opacity-50"></i>
                </div>
            `;
            keyMetricsDiv.appendChild(card);
        });
    }

    // 更新职业路径
    updateCareerPaths() {
        const careerPathsDiv = document.getElementById('careerPaths');
        const paths = this.dataManager.getCareerPathsData();
        
        if (paths.length === 0) {
            careerPathsDiv.innerHTML = '<p class="text-muted text-center">请选择至少一个专业</p>';
            return;
        }
        
        careerPathsDiv.innerHTML = '';
        
        paths.forEach(path => {
            const pathItem = document.createElement('div');
            pathItem.className = 'career-path-item fade-in';
            
            let companiesHTML = '';
            if (path.companies && path.companies.length > 0) {
                companiesHTML = `
                    <div class="path-companies">
                        ${path.companies.map(company => 
                            `<span class="company-tag">${company}</span>`
                        ).join('')}
                    </div>
                `;
            }
            
            pathItem.innerHTML = `
                <div class="path-title">${path.title}</div>
                <div class="path-duration">
                    <i class="far fa-clock me-1"></i>${path.duration}
                </div>
                ${companiesHTML}
            `;
            
            careerPathsDiv.appendChild(pathItem);
        });
    }

    // 显示添加专业模态框
    showAddMajorModal() {
        const majorGrid = document.getElementById('majorGrid');
        const filteredMajors = this.dataManager.getFilteredMajors();
        
        majorGrid.innerHTML = '';
        
        filteredMajors.forEach(major => {
            const isSelected = this.dataManager.selectedMajors.has(major.id);
            
            const col = document.createElement('div');
            col.className = 'col-6 col-md-4';
            col.innerHTML = `
                <div class="major-card ${isSelected ? 'selected' : ''}" 
                     data-id="${major.id}"
                     style="border-color: ${isSelected ? major.color : 'transparent'}">
                    ${isSelected ? '<div class="major-badge"><i class="fas fa-check"></i></div>' : ''}
                    <div class="mb-2">
                        <span class="badge" style="background-color: ${major.color}">
                            ${this.getCollegeName(major.college)}
                        </span>
                    </div>
                    <h6 class="mb-1">${major.name}</h6>
                    <div class="small text-muted">
                        <div>就业率: ${major.data['2024'].employment_rate}%</div>
                        <div>起薪: ${major.data['2024'].avg_starting_salary.toLocaleString()}元</div>
                    </div>
                </div>
            `;
            
            col.querySelector('.major-card').addEventListener('click', () => {
                this.toggleMajorInModal(major.id);
            });
            
            majorGrid.appendChild(col);
        });
        
        // 显示模态框
        const modal = new bootstrap.Modal(document.getElementById('addMajorModal'));
        modal.show();
    }

    // 在模态框中切换专业选择
    toggleMajorInModal(majorId) {
        const card = document.querySelector(`.major-card[data-id="${majorId}"]`);
        const isSelected = card.classList.contains('selected');
        
        if (isSelected) {
            card.classList.remove('selected');
            card.querySelector('.major-badge')?.remove();
        } else {
            card.classList.add('selected');
            card.innerHTML = `<div class="major-badge"><i class="fas fa-check"></i></div>` + card.innerHTML;
        }
    }

    // 确认添加专业
    confirmAddMajors() {
        const selectedCards = document.querySelectorAll('.major-card.selected');
        const selectedIds = Array.from(selectedCards).map(card => card.dataset.id);
        
        this.dataManager.selectedMajors = new Set(selectedIds);
        
        // 更新专业选择框
        const majorFilter = document.getElementById('majorFilter');
        Array.from(majorFilter.options).forEach(option => {
            option.selected = selectedIds.includes(option.value);
        });
        
        // 更新UI
        this.chartManager.updateCharts();
        this.renderSelectedMajors();
        this.updateKeyMetrics();
        this.updateCareerPaths();
        
        // 关闭模态框
        const modal = bootstrap.Modal.getInstance(document.getElementById('addMajorModal'));
        modal.hide();
    }

    // 过滤专业卡片
    filterMajorCards(searchTerm) {
        const cards = document.querySelectorAll('.major-card');
        const searchLower = searchTerm.toLowerCase();
        
        cards.forEach(card => {
            const majorName = card.querySelector('h6').textContent.toLowerCase();
            const parentCol = card.closest('.col-6, .col-md-4');
            
            if (searchTerm === '' || majorName.includes(searchLower)) {
                parentCol.style.display = 'block';
            } else {
                parentCol.style.display = 'none';
            }
        });
    }

    // 应用指标选择
    applyIndicatorSelection() {
        const checkboxes = document.querySelectorAll('#indicatorList input[type="checkbox"]:checked');
        const selectedIndicators = Array.from(checkboxes).map(cb => cb.value);
        
        if (selectedIndicators.length < 3) {
            alert('请至少选择3个指标！');
            return;
        }
        
        this.dataManager.setIndicators(selectedIndicators);
        this.chartManager.updateCharts();
        
        // 关闭模态框
        const modal = bootstrap.Modal.getInstance(document.getElementById('indicatorModal'));
        modal.hide();
    }

    // 重置筛选
    resetFilters() {
        // 重置数据管理器
        this.dataManager.setupDefaultSelections();
        this.dataManager.setYear(2024);
        this.dataManager.setCollege('all');
        
        // 重置UI
        document.getElementById('collegeFilter').value = 'all';
        document.getElementById('yearRange').value = 2024;
        document.getElementById('yearDisplay').textContent = '2024';
        
        this.renderMajorOptions();
        this.renderIndicatorList();
        this.chartManager.updateCharts();
        this.renderSelectedMajors();
        this.updateKeyMetrics();
        this.updateCareerPaths();
    }

    // 导出仪表盘
    exportDashboard() {
        const radarChart = this.chartManager.radarChart;
        if (radarChart) {
            const dataURL = radarChart.getDataURL({
                type: 'png',
                pixelRatio: 2,
                backgroundColor: '#fff'
            });
            
            const link = document.createElement('a');
            link.download = `专业对比雷达图_${new Date().toISOString().split('T')[0]}.png`;
            link.href = dataURL;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    }

    // 更新UI
    updateUI() {
        this.renderSelectedMajors();
        this.updateKeyMetrics();
        this.updateCareerPaths();
    }

    // 辅助方法：获取学院名称
    getCollegeName(collegeId) {
        const colleges = {
            'engineering': '工程学院',
            'science': '理学院',
            'business': '商学院',
            'arts': '文学院'
        };
        return colleges[collegeId] || collegeId;
    }

    // 辅助方法：生成随机颜色
    getRandomColor(alpha = 1) {
        const colors = [
            'rgba(67, 97, 238, ${alpha})',
            'rgba(58, 12, 163, ${alpha})',
            'rgba(247, 37, 133, ${alpha})',
            'rgba(76, 201, 240, ${alpha})',
            'rgba(114, 9, 183, ${alpha})',
            'rgba(248, 150, 30, ${alpha})',
            'rgba(0, 184, 148, ${alpha})',
            'rgba(253, 203, 110, ${alpha})',
            'rgba(225, 112, 85, ${alpha})',
            'rgba(108, 92, 231, ${alpha})'
        ];
        return colors[Math.floor(Math.random() * colors.length)].replace('${alpha}', alpha);
    }
}