interface NutritionData {
    carbs?: number;
    protein?: number;
    fat?: number;
}

export default function NutrientChart({ nutrition, showWeights = false }: { nutrition: NutritionData; showWeights?: boolean }) {
    const { carbs = 0, protein = 0, fat = 0 } = nutrition;
    const total = carbs + protein + fat;
    const nutrients = [
        { key: 'carbs', label: '탄수화물', weight: carbs },
        { key: 'protein', label: '단백질', weight: protein },
        { key: 'fat', label: '지방', weight: fat }
    ];

    return (
        <figure className="nutrient-summary">
            <figcaption>3대 영양소 중량 비율</figcaption>
            {total === 0 && <p>영양소 합계가 0g으로 표시할 비율이 없습니다.</p>}
            {total > 0 && (
                <div className="nutrient-bars" aria-hidden="true">
                    {nutrients.filter(item => item.weight > 0).map(item => (
                        <span key={item.key} className={`n-bar ${item.key}`} style={{ width: `${item.weight / total * 100}%` }} />
                    ))}
                </div>
            )}
            {(total > 0 || showWeights) && (
                <ul className="nutrient-labels">
                    {nutrients.map(item => (
                        <li key={item.key}><span aria-hidden="true" className={`n-bar ${item.key}`} />
                            {item.label}{total > 0 && ` ${Math.round(item.weight / total * 100)}%`}
                            {showWeights && ` · ${item.weight.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}g`}
                        </li>
                    ))}
                </ul>
            )}
        </figure>
    );
}
