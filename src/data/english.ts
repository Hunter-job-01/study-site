import { Subject } from '../types';

export const english: Subject = {
    id: 'english',
    title: 'لغة الأعمال بالإنجليزية',
    short: 'لغة الأعمال',
    exam: '2027-01-10T13:00:00+02:00',
    intro: 'الامتحان يوم الأحد 10 يناير، والأسئلة إنجليزي اختيار من متعدد. المنهج: أساسيات المحاسبة، المدين والدائن والمعادلة المحاسبية، تحليل CVP، نقطة التعادل، النسب المالية، وتحليل SWOT. الشرح هنا بالعربي والمصطلح بالإنجليزي، والأسئلة بنفس صيغة الامتحان.',
    ready: true,
    sections: [
        {
            id: 'e1',
            title: 'Accounting basics',
            chunks: [
                {
                    id: 'e1-1',
                    title: 'What is accounting',
                    idea: [
                        'Accounting is an information system that identifies, measures, and communicates economic events. التلات أفعال دول هما التعريف: identify, measure, communicate.',
                        'Business organizations: sole proprietorship (ملك شخص واحد), partnership (شراكة), corporation (شركة مساهمة).',
                        'Users: internal users (managers, production manager) and external users (investors, creditors, tax authority).',
                        'Branches: financial accounting for external users, managerial accounting for internal users, cost accounting, auditing.',
                    ],
                    example: 'مدير الإنتاج مستخدم داخلي بيحتاج تقارير تكلفة. المستثمر مستخدم خارجي بيحتاج القوائم المالية. عشان كده financial accounting للخارج وmanagerial accounting للداخل.',
                    checks: [
                        {
                            id: 'e1-1-k',
                            q: 'Which branch of accounting provides information for external users?',
                            options: ['Managerial accounting', 'Financial accounting', 'Cost accounting', 'Auditing'],
                            correct: 1,
                            why: 'Financial accounting بيطلع معلومات للخارج. Managerial للداخل.',
                            hint: 'External = financial.',
                        },
                        {
                            id: 'e1-1-k2',
                            q: 'A business owned by one person is called a:',
                            options: ['Partnership', 'Corporation', 'Sole proprietorship', 'Joint stock'],
                            correct: 2,
                            why: 'Sole proprietorship = ملك شخص واحد. Partnership شراكة، corporation شركة مساهمة.',
                            hint: 'Sole = واحد.',
                        },
                    ],
                },
                {
                    id: 'e1-2',
                    title: 'The accounting equation',
                    idea: [
                        'المعادلة الأساسية: Assets = Liabilities + Owner’s Equity.',
                        'وبالتالي Owner’s Equity = Assets − Liabilities.',
                        'والمعادلة الموسعة: Owner’s Equity = Capital + Revenues − Drawings − Expenses.',
                        'Assets حاجات الشركة بتملكها (cash, equipment, land, accounts receivable). Liabilities التزامات على الشركة (accounts payable, bank loan).',
                    ],
                    example: 'Assets 25,000 وLiabilities 10,000، يبقى Equity = 15,000. أي رقم في المعادلة بيطلع من التانيين.',
                    checks: [
                        {
                            id: 'e1-2-k',
                            q: 'Assets = $25,000 and liabilities = $10,000. Owner’s equity is:',
                            options: ['$15,000', '$25,000', '$35,000', '$10,000'],
                            correct: 0,
                            why: 'Equity = Assets − Liabilities = 25000 − 10000 = 15000.',
                            hint: 'اطرح الالتزامات من الأصول.',
                        },
                    ],
                },
                {
                    id: 'e1-3',
                    title: 'Debits and credits',
                    idea: [
                        'Double entry: كل عملية لازم total debits = total credits.',
                        'Debit-normal accounts: assets, expenses, drawings. Credit-normal accounts: liabilities, revenues, capital.',
                        'وعشان كده الزيادة في الأصول debit، والزيادة في الالتزامات credit.',
                    ],
                    example: 'لو جبت equipment بـ5000 كاش: equipment (asset) يزيد debit 5000، وcash (asset) يقل credit 5000. المدين = الدائن.',
                    checks: [
                        {
                            id: 'e1-3-k',
                            q: 'Which group are credit-normal accounts?',
                            options: ['Assets, expenses, drawings', 'Liabilities, revenues, capital', 'Assets, liabilities, revenues', 'Expenses, liabilities, capital'],
                            correct: 1,
                            why: 'Liabilities وrevenues وcapital كلهم credit-normal.',
                            hint: 'اللي مش أصول ولا مصاريف.',
                        },
                    ],
                },
            ],
        },
        {
            id: 'e2',
            title: 'CVP and high-low method',
            chunks: [
                {
                    id: 'e2-1',
                    title: 'Cost behaviour and high-low',
                    idea: [
                        'Mixed cost = fixed part + variable part. المعادلة: Total cost = Fixed cost + (Variable rate × Activity).',
                        'High-low method: Variable rate = (Highest cost − Lowest cost) ÷ (Highest activity − Lowest activity).',
                        'وبعدها Fixed cost = Total cost − (Variable rate × Activity).',
                        'وفي contribution margin: Sales − Variable costs = Contribution margin، وبعدها CM − Fixed costs = Profit.',
                    ],
                    example: 'Highest 10,000 hours cost 25,000، وlowest 4,000 hours cost 13,000. Variable rate = 12,000 ÷ 6,000 = 2 per hour. Fixed = 13,000 − 8,000 = 5,000.',
                    checks: [
                        {
                            id: 'e2-1-k',
                            q: 'High activity 10,000 hours costs $25,000; low activity 4,000 hours costs $13,000. The variable rate is:',
                            options: ['$2 per hour', '$2.5 per hour', '$1.5 per hour', '$3 per hour'],
                            correct: 0,
                            why: '(25,000 − 13,000) ÷ (10,000 − 4,000) = 12,000 ÷ 6,000 = $2.',
                            hint: 'فرق التكلفة ÷ فرق النشاط.',
                        },
                    ],
                },
                {
                    id: 'e2-2',
                    title: 'Break-even',
                    idea: [
                        'Break-even point = Fixed costs ÷ Contribution margin per unit.',
                        'وبالجنيه: Break-even sales = Fixed costs ÷ Contribution margin ratio.',
                        'Contribution margin ratio = Contribution margin ÷ Sales.',
                        'At break-even, profit = zero. وكل وحدة بعد كده بتزود الربح بمقدار الـCM للوحدة.',
                    ],
                    example: 'Fixed costs 10,000، وسعر البيع 50 والتكلفة المتغيرة 30، يبقى CM للوحدة 20. Break-even = 10,000 ÷ 20 = 500 وحدة.',
                    checks: [
                        {
                            id: 'e2-2-k',
                            q: 'Fixed costs are $10,000, selling price $50, variable cost $30. Break-even in units is:',
                            options: ['200', '500', '333', '1,000'],
                            correct: 1,
                            why: 'CM = 50 − 30 = 20. Break-even = 10,000 ÷ 20 = 500 units.',
                            hint: 'ثابت ÷ هامش المساهمة للوحدة.',
                        },
                    ],
                },
            ],
        },
        {
            id: 'e3',
            title: 'Financial ratios',
            chunks: [
                {
                    id: 'e3-1',
                    title: 'Reading the numbers',
                    idea: [
                        'Liquidity: Current ratio = Current assets ÷ Current liabilities. Quick ratio = (Current assets − Inventory) ÷ Current liabilities.',
                        'Profitability: Gross profit margin = Gross profit ÷ Sales. Net profit margin = Net profit ÷ Sales.',
                        'Efficiency: Inventory turnover = Cost of goods sold ÷ Average inventory.',
                        'Solvency: Debt ratio = Total liabilities ÷ Total assets.',
                        'والنسب بتتقارن بفترات سابقة أو بمنافسين، والرقم لوحده مش معناه حاجة.',
                    ],
                    example: 'Current assets 60,000 وcurrent liabilities 30,000، يبقى current ratio = 2. ولو inventory 10,000، الـquick ratio = 50,000 ÷ 30,000 = 1.67.',
                    checks: [
                        {
                            id: 'e3-1-k',
                            q: 'Current assets $60,000, inventory $10,000, current liabilities $30,000. The quick ratio is:',
                            options: ['2.0', '1.67', '0.5', '3.0'],
                            correct: 1,
                            why: '(60,000 − 10,000) ÷ 30,000 = 1.67. الـquick ratio بيشيل المخزون.',
                            hint: 'اطرح المخزون الأول.',
                        },
                    ],
                },
            ],
        },
        {
            id: 'e4',
            title: 'SWOT analysis',
            chunks: [
                {
                    id: 'e4-1',
                    title: 'The four boxes',
                    idea: [
                        'Strengths وWeaknesses عوامل داخلية بتتحكم فيها الشركة.',
                        'Opportunities وThreats عوامل خارجية مش بتتحكم فيها.',
                        'التحليل بيستخدم في حالة عملية: بتقرأ وضع شركة وتحدد كل بند في خانته.',
                        'والهدف منه قرار: بتستغل القوة والفرصة، وتصلح الضعف، وتتحوط للتهديد.',
                    ],
                    example: 'Brand قوي = strength. معدات قديمة = weakness. سوق جديد = opportunity. منافس بأسعار أقل = threat.',
                    checks: [
                        {
                            id: 'e4-1-k',
                            q: 'In SWOT analysis, opportunities and threats are:',
                            options: ['Internal factors', 'External factors', 'Financial ratios', 'Accounting entries'],
                            correct: 1,
                            why: 'الفرص والتهديدات خارجية. القوة والضعف داخلية.',
                            hint: 'اللي مش تحت سيطرتك.',
                        },
                    ],
                },
            ],
        },
    ],
    terms: [],
    mcq: [],
    essays: [],
};
