/**
 * =========================================================
 * 打工魂：阴间电梯 - 奖励弹窗系统
 * =========================================================
 * 显示获得物品/装备的弹窗
 */

(function() {
    'use strict';

    window.RewardPopup = {
        isVisible: false,
        currentCallback: null,

        /**
         * 初始化
         */
        init: function() {
            this._createElements();
        },

        /**
         * 创建DOM元素
         */
        _createElements: function() {
            if (document.getElementById('reward-popup')) return;

            var popup = document.createElement('div');
            popup.id = 'reward-popup';
            popup.className = 'reward-popup hidden';
            popup.innerHTML = [
                '<div class="reward-box">',
                '  <div class="reward-header">🎁 获得物品</div>',
                '  <div class="reward-icon" id="reward-icon">🎮</div>',
                '  <div class="reward-name" id="reward-name">物品名称</div>',
                '  <div class="reward-desc" id="reward-desc">物品描述</div>',
                '  <div class="reward-stats" id="reward-stats"></div>',
                '  <button class="reward-btn" id="reward-confirm">[ 装备 ]</button>',
                '</div>'
            ].join('\n');

            document.getElementById('game-container').appendChild(popup);

            // 绑定确认按钮
            var confirmBtn = document.getElementById('reward-confirm');
            confirmBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('[RewardPopup] 确认按钮被点击');
                RewardPopup.hide();
            });
            
            // 确保按钮可点击
            confirmBtn.style.pointerEvents = 'auto';
            confirmBtn.style.cursor = 'pointer';
            
            console.log('[RewardPopup] 初始化完成');
        },

        /**
         * 显示奖励弹窗
         */
        show: function(item, callback) {
            console.log('[RewardPopup] 显示奖励:', item.name);
            this.isVisible = true;
            this.currentCallback = callback;

            var popup = document.getElementById('reward-popup');
            popup.classList.remove('hidden');
            popup.style.display = 'flex';  // 确保显示

            document.getElementById('reward-icon').textContent = item.icon || '🎁';
            document.getElementById('reward-name').textContent = item.name || '未知物品';
            document.getElementById('reward-desc').textContent = item.desc || '';
            
            var statsEl = document.getElementById('reward-stats');
            if (item.stats) {
                statsEl.innerHTML = item.stats;
                statsEl.classList.remove('hidden');
            } else {
                statsEl.classList.add('hidden');
            }

            var btnText = item.btnText || '[ 确定 ]';
            document.getElementById('reward-confirm').textContent = btnText;
        },

        /**
         * 隐藏弹窗
         */
        hide: function() {
            console.log('[RewardPopup] 隐藏弹窗');
            this.isVisible = false;
            var popup = document.getElementById('reward-popup');
            if (popup) {
                popup.classList.add('hidden');
                popup.style.display = 'none';
            }

            var cb = this.currentCallback;
            this.currentCallback = null;
            
            if (cb) {
                console.log('[RewardPopup] 执行回调');
                setTimeout(function() {
                    cb();
                }, 100);
            }
        },

        /**
         * 显示工牌获得
         */
        showBadge: function(callback) {
            this.show({
                icon: '🪪',
                name: '员工工牌',
                desc: '阴间电梯™集团 - 临时工证',
                stats: '<div class="stat-line">✓ 解锁电梯权限</div><div class="stat-line">✓ 允许加班</div>',
                btnText: '[ 佩戴 ]'
            }, callback);
        },

        /**
         * 显示武器获得
         */
        showWeapon: function(callback) {
            this.show({
                icon: '⌨️',
                name: '实习生键盘',
                desc: '破旧的薄膜键盘，但能用',
                stats: '<div class="stat-line">攻击力: +10</div><div class="stat-line">打字速度: +5%</div><div class="stat-line">[初始装备]</div>',
                btnText: '[ 装备 ]'
            }, callback);
        },

        /**
         * 显示队友获得
         */
        showTeammate: function(callback) {
            this.show({
                icon: '👔',
                name: '实习生·小王',
                desc: '刚入职的新人，干活卖力',
                stats: '<div class="stat-line">HP: 80</div><div class="stat-line">攻击: 15</div><div class="stat-line">特性: 自动攻击敌人</div>',
                btnText: '[ 编入小队 ]'
            }, callback);
        },

        /**
         * 显示下午茶券
         */
        showTeaTicket: function(callback) {
            this.show({
                icon: '🎫',
                name: '下午茶券',
                desc: '可在茶水间兑换一次抽奖',
                stats: '<div class="stat-line" style="color:#ffaa00">稀有度: ★★★</div>',
                btnText: '[ 收下 ]'
            }, callback);
        }
    };

})();


