import React, { useState } from 'react';
import { AppSettings, settingService } from '../../../../common/api/settingService';

const SettingManager: React.FC = () => {
    const [settings, setSettings] = useState<AppSettings>(settingService.getSettings());

    const handleSave = () => {
        settingService.saveSettings(settings);
        alert("설정이 저장되었습니다.");
    };

    return (
        <div className="setting-manager page-section">
            <h2>⚙️ 앱 환경 설정</h2>
            
            <div className="form-group" style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px' }}>식단 카테고리 (쉼표로 구분)</label>
                <input 
                    type="text" 
                    value={settings.categories} 
                    onChange={e => setSettings({...settings, categories: e.target.value})}
                    placeholder="예: 주식, 국, 메인반찬, 밑반찬"
                    style={{ width: '100%', padding: '10px' }}
                />
                <p style={{ fontSize: '0.8rem', color: '#666', marginTop: '4px' }}>
                    식단 생성 시 구성되는 항목들의 순서와 이름입니다.
                </p>
            </div>

            {/* 요일별 식사 횟수 설정 등 추가 UI 가능 */}

            <div style={{ textAlign: 'right' }}>
                <button className="primary-btn" onClick={handleSave}>
                    설정 저장하기
                </button>
            </div>
        </div>
    );
};

export default SettingManager;