import React, { useState } from 'react';
import { AutoConfigs } from '../api/types';

interface GeneratorConfigModalProps {
    initialConfig: AutoConfigs; // AutoConfigs 타입으로 변경
    onGenerate: (config: AutoConfigs) => void; // AutoConfigs 타입으로 변경
    onClose: () => void;
}

const GeneratorConfigModal: React.FC<GeneratorConfigModalProps> = ({ initialConfig, onGenerate, onClose }) => {
    const [config, setConfig] = useState<AutoConfigs>(initialConfig); // AutoConfigs 타입으로 변경

    return (
        <div className="modal-overlay">
            <div className="modal-content card">
                <h2>식단 생성 설정</h2>
                
                <div className="form-group">
                    <label>시작 날짜</label>
                    <input type="date" value={config.startDate || ''} onChange={e => setConfig({...config, startDate: e.target.value})} />
                </div>

                <div className="form-group">
                    <label>종료 날짜</label>
                    <input type="date" value={config.endDate || ''} onChange={e => setConfig({...config, endDate: e.target.value})} />
                </div>

                <div className="form-group">
                    <label>하루 식사 횟수</label>
                    <input 
                        type="number" 
                        value={config.mealsPerDay || 0} // number 타입이 아닐 경우를 대비해 0으로 폴백
                        onChange={e => setConfig({...config, mealsPerDay: Number(e.target.value)})} 
                    />
                </div>

                <div className="modal-actions" style={{ marginTop: '20px' }}>
                    <button className="secondary-btn" onClick={onClose}>취소</button>
                    <button className="primary-btn" onClick={() => onGenerate(config)}>
                        자동 식단 생성 시작
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GeneratorConfigModal;