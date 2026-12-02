/**
 * The Maker Lab's starting content: the LineRun project fully documented, the
 * seven other projects as cards, and the three team members. Loaded by
 * `npm run seed:lab` (src/db/seedLab.js). Edit it here or, once seeded, through
 * the staff endpoints; seeding never overwrites a row that already exists.
 *
 * The art strings are our own inline SVG, never user input.
 */
export const LAB_SEED = {
	"projects": [
		{
			"id": "linerun",
			"name": "روبوت تتبع الخط LineRun",
			"summary": "روبوت صغير بأقل من 25 دولارًا يتبع خطًا أسود، موثّق بأخطائه الحقيقية ليتعلم منه المبتدئ.",
			"status": "in-progress",
			"field": "روبوتات",
			"updated": "2026-11-28",
			"lab": true,
			"art": "<svg viewBox=\"0 0 400 220\" preserveAspectRatio=\"xMidYMid slice\" aria-hidden=\"true\"><path d=\"M-10 165 C80 165 100 85 200 85 S330 155 410 95\" fill=\"none\" stroke=\"var(--color-ink)\" stroke-width=\"12\" stroke-linecap=\"round\"/><g transform=\"translate(198 87) rotate(-8)\"><rect x=\"-22\" y=\"-26\" width=\"34\" height=\"9\" rx=\"3\" fill=\"var(--color-ink)\"/><rect x=\"-22\" y=\"17\" width=\"34\" height=\"9\" rx=\"3\" fill=\"var(--color-ink)\"/><rect x=\"-30\" y=\"-17\" width=\"62\" height=\"34\" rx=\"7\" fill=\"var(--color-glow)\"/><circle cx=\"26\" cy=\"-10\" r=\"2.6\" fill=\"#fff\"/><circle cx=\"26\" cy=\"-5\" r=\"2.6\" fill=\"#fff\"/><circle cx=\"26\" cy=\"0\" r=\"2.6\" fill=\"#fff\"/><circle cx=\"26\" cy=\"5\" r=\"2.6\" fill=\"#fff\"/><circle cx=\"26\" cy=\"10\" r=\"2.6\" fill=\"#fff\"/></g></svg>"
		},
		{
			"id": "robotic-arm",
			"name": "ذراع روبوتية تعليمية",
			"summary": "ذراع بثلاث درجات حرية مطبوعة بالكامل لتعليم الحركة العكسية.",
			"status": "prototype",
			"field": "روبوتات",
			"updated": "2026-11-12",
			"lab": true
		},
		{
			"id": "air-station",
			"name": "محطة رصد جودة الهواء",
			"summary": "محطة صغيرة تقيس الغبار الدقيق والحرارة والرطوبة وتعرضها على لوحة معلومات.",
			"status": "in-progress",
			"field": "إلكترونيات",
			"updated": "2026-11-20",
			"lab": true
		},
		{
			"id": "bt-car",
			"name": "سيارة تتحكم بها عبر البلوتوث",
			"summary": "سيارة بأربع عجلات يقودها الهاتف، مناسبة لأول مشروع روبوتات.",
			"status": "completed",
			"field": "روبوتات",
			"updated": "2026-09-30",
			"lab": true
		},
		{
			"id": "smart-plant",
			"name": "نظام ري ذكي للنباتات",
			"summary": "يقيس رطوبة التربة ويسقي النبات تلقائيًا ويرسل تنبيهًا عند نفاد الماء.",
			"status": "researching",
			"field": "إلكترونيات",
			"updated": "2026-11-02",
			"lab": false,
			"owner": "ليث م."
		},
		{
			"id": "obstacle-bot",
			"name": "روبوت تجنب العوائق",
			"summary": "روبوت يتجول بحرية ويتفادى العوائق بحساس فوق صوتي.",
			"status": "idea",
			"field": "روبوتات",
			"updated": "2026-10-18",
			"lab": false,
			"owner": "رنا ك."
		},
		{
			"id": "solar-tracker",
			"name": "متتبع للشمس للألواح الشمسية",
			"summary": "قاعدة متحركة توجّه اللوح نحو الشمس لرفع كفاءة التوليد.",
			"status": "paused",
			"field": "ميكانيك",
			"updated": "2026-08-15",
			"lab": false,
			"owner": "سامر ع."
		},
		{
			"id": "led-matrix",
			"name": "شاشة LED تفاعلية",
			"summary": "مصفوفة إضاءة تعرض نصوصًا ورسومًا متحركة وتتفاعل مع الصوت.",
			"status": "completed",
			"field": "برمجة",
			"updated": "2026-09-05",
			"lab": true
		}
	],
	"members": {
		"karam": {
			"name": "كرم الحلبي",
			"bio": "مهندس إلكترونيات يقود مشاريع الروبوتات التعليمية ويحب شرح الأخطاء أكثر من النجاحات.",
			"skills": [
				"تصميم الدارات",
				"برمجة المتحكمات",
				"التحكم PID"
			],
			"links": [
				{
					"name": "LinkedIn",
					"url": ""
				},
				{
					"name": "GitHub",
					"url": ""
				}
			]
		},
		"mais": {
			"name": "ميس درويش",
			"bio": "مصممة ميكانيكية تعمل على الهياكل المطبوعة والدارات المطبوعة.",
			"skills": [
				"CAD",
				"تصميم PCB",
				"الطباعة ثلاثية الأبعاد"
			],
			"links": [
				{
					"name": "LinkedIn",
					"url": ""
				}
			]
		},
		"omar": {
			"name": "عمر السعدي",
			"bio": "مسؤول الاختبار والتوثيق، يحوّل كل تجربة إلى خطوات يستطيع غيره تكرارها.",
			"skills": [
				"الاختبار",
				"التوثيق التقني",
				"استكشاف الأخطاء"
			],
			"links": []
		}
	},
	"details": {
		"linerun": {
			"info": {
				"duration": "3 أسابيع",
				"tools": [
					"مكواة لحام",
					"مفك",
					"حاسوب مع Arduino IDE",
					"طابعة 3D (اختياري)"
				],
				"open": true,
				"license": "MIT للكود، CC BY للتصميم",
				"audience": "طلاب الثانوية والجامعة والهواة",
				"langs": "العربية"
			},
			"spec": {
				"summary": "LineRun روبوت صغير بعجلتين يتبع خطًا أسود على أرضية فاتحة. تقرأ خمسة حساسات موقع الخط، فيحسب المتحكم مقدار الانحراف ويضبط سرعة كل محرك ليبقى الروبوت فوق الخط.",
				"arch": [
					{
						"t": "الخط الأسود",
						"s": "على الأرض"
					},
					{
						"t": "مصفوفة الحساسات",
						"s": "5 × TCRT5000"
					},
					{
						"t": "Arduino Nano",
						"s": "الخطأ و PID"
					},
					{
						"t": "مشغّل المحركات",
						"s": "TB6612FNG"
					},
					{
						"t": "المحركان",
						"s": "N20 · 1:30"
					}
				],
				"steps": [
					{
						"t": "قراءة الحساسات",
						"d": "تُقرأ القيم الخمس 500 مرة في الثانية وتُحوَّل إلى أبيض أو أسود حسب عتبة المعايرة."
					},
					{
						"t": "حساب الخطأ",
						"d": "متوسط موزون لمواقع الحساسات يعطي رقمًا بين -2 و+2 يبيّن بعد الروبوت عن مركز الخط."
					},
					{
						"t": "تطبيق PID",
						"d": "يحوّل الخطأ إلى فرق في السرعة بين العجلتين."
					},
					{
						"t": "تحريك المحركين",
						"d": "يتسارع المحرك الأبطأ ويتباطأ الآخر فيعود الروبوت إلى الخط."
					}
				],
				"table": [
					[
						"المتحكم",
						"Arduino Nano"
					],
					[
						"الحساسات",
						"5 × TCRT5000"
					],
					[
						"المحركات",
						"2 × N20 (1:30)"
					],
					[
						"مشغّل المحركات",
						"TB6612FNG"
					],
					[
						"التغذية",
						"LiPo 2S · 7.4 V"
					],
					[
						"الأبعاد",
						"10 × 8 cm"
					],
					[
						"الوزن",
						"120 g"
					],
					[
						"زمن التشغيل",
						"≈ 90 min"
					]
				],
				"tech": "يعمل الكود على ATmega328P. تُقرأ الحساسات من المداخل التناظرية ثم يُحسب الخطأ بمتوسط موزون، ويُمرَّر إلى PID بفترة تحديث 2 ملي ثانية. تُرسل النتيجة إلى المحركين كإشارتي PWM. التغذية من بطارية 2S عبر منظم 5 فولت للمتحكم، بينما تتصل المحركات بالبطارية مباشرة عبر المشغّل.",
				"similar": [
					{
						"name": "Pololu 3pi+",
						"field": "روبوتات تعليمية",
						"why": "نفس مبدأ مصفوفة الحساسات و PID، لكنه جاهز ومرتفع الثمن (نحو 100 دولار)، فلا يشرح البناء.",
						"skill": "التحكم PID",
						"url": "https://www.pololu.com"
					},
					{
						"name": "روبوت تتبع الخط بحساسين",
						"field": "مشاريع هواة",
						"why": "أبسط وأرخص، لكنه يتحرك بخشونة في المنعطفات لقلة الحساسات.",
						"skill": "برمجة Arduino",
						"url": "https://www.instructables.com"
					}
				]
			},
			"stages": [
				{
					"id": "stage-1",
					"title": "تحديد المتطلبات",
					"date": "2026-09-14",
					"status": "done",
					"did": "كتبنا قائمة المتطلبات وحدّدنا سقف التكلفة بـ25 دولارًا.",
					"why": "لمنع تضخم المشروع من البداية.",
					"tools": [
						"ورقة",
						"نقاش الفريق"
					],
					"result": "وثيقة متطلبات من صفحة واحدة.",
					"learned": "تحديد ما لا يدخل في المشروع وفّر علينا أسبوعًا كاملًا لاحقًا."
				},
				{
					"id": "stage-2",
					"title": "اختيار المكونات",
					"date": "2026-09-21",
					"status": "done",
					"did": "قارنا بين TCRT5000 و QTR-8A وحساسات منفصلة.",
					"why": "للموازنة بين الدقة والتكلفة.",
					"tools": [
						"Datasheets",
						"جدول مقارنة"
					],
					"result": "اخترنا TCRT5000 بسعر 0.6 دولار للحساس.",
					"problem": "QTR-8A دقيق لكنه يرفع التكلفة 9 دولارات.",
					"learned": "الدقة العالية لا تفيد إذا كانت سرعة الروبوت هي القيد الحقيقي."
				},
				{
					"id": "stage-3",
					"title": "النموذج على اللوحة التجريبية",
					"date": "2026-09-28",
					"status": "done",
					"did": "وصلنا الحساسات والمحركات على breadboard واختبرنا القراءات.",
					"why": "لاختبار الفكرة قبل اللحام.",
					"tools": [
						"Breadboard",
						"Arduino IDE",
						"مقياس متعدد"
					],
					"result": "قراءات صحيحة لكنها متذبذبة.",
					"problem": "القراءات تتغير حسب إضاءة الغرفة.",
					"next": "إضافة معايرة تلقائية.",
					"learned": "الإضاءة المحيطة تغيّر القيم أكثر مما يغيّرها الخط نفسه."
				},
				{
					"id": "stage-4",
					"title": "برمجة التحكم PID",
					"date": "2026-10-08",
					"status": "done",
					"did": "كتبنا حساب الخطأ الموزون ثم تحكم PID.",
					"why": "التحكم التناسبي وحده يتأرجح.",
					"tools": [
						"Arduino IDE",
						"Serial Plotter"
					],
					"result": "يتبع الخط بثبات على المستقيمات.",
					"problem": "اهتزاز في المنعطفات.",
					"next": "ضبط المعاملات.",
					"learned": "ضبط Kd قبل رفع Kp يقلل الاهتزاز بوضوح."
				},
				{
					"id": "stage-5",
					"title": "تصميم الدارة والهيكل",
					"date": "2026-10-20",
					"status": "in-progress",
					"did": "رسمنا لوحة 10 × 8 سم مع الحساسات في المقدمة، وصممنا الهيكل في Fusion.",
					"why": "لإزالة الأسلاك وتثبيت المسافة بين الحساسات والأرض.",
					"tools": [
						"KiCad",
						"Fusion",
						"طابعة 3D"
					],
					"result": "النسخة الأولى من اللوحة قيد التصنيع.",
					"problem": "إعادة تشغيل Arduino عند إقلاع المحركات.",
					"next": "مكثف 470µF وتغذية منفصلة للمحركات."
				},
				{
					"id": "stage-6",
					"title": "الاختبار النهائي",
					"date": "2026-11-05",
					"status": "not-started",
					"did": "اختبار 50 لفة على مضمار موحّد وتسجيل زمن كل لفة.",
					"why": "لقياس مؤشرات النجاح بالأرقام."
				}
			],
			"parts": [
				{
					"id": "part-1",
					"name": "Arduino Nano",
					"fn": "المتحكم الرئيسي",
					"qty": 1,
					"alt": "Pro Micro",
					"price": 4.5,
					"url": "",
					"required": true,
					"stage": "stage-3"
				},
				{
					"id": "part-2",
					"name": "حساس TCRT5000",
					"fn": "قراءة موقع الخط",
					"qty": 5,
					"alt": "مصفوفة QTR-5A",
					"price": 0.6,
					"url": "",
					"required": true,
					"stage": "stage-2"
				},
				{
					"id": "part-3",
					"name": "مشغّل TB6612FNG",
					"fn": "قيادة المحركين",
					"qty": 1,
					"alt": "L298N (أكبر وأقل كفاءة)",
					"price": 2.5,
					"url": "",
					"required": true,
					"stage": "stage-3"
				},
				{
					"id": "part-4",
					"name": "محرك N20 بنسبة 1:30",
					"fn": "تحريك الروبوت",
					"qty": 2,
					"alt": "N20 بنسبة 1:50 (أبطأ)",
					"price": 3,
					"url": "",
					"required": true,
					"stage": "stage-3"
				},
				{
					"id": "part-5",
					"name": "بطارية LiPo 2S 450mAh",
					"fn": "التغذية",
					"qty": 1,
					"alt": "4 × AA مع حامل",
					"price": 5,
					"url": "",
					"required": true,
					"stage": "stage-5"
				},
				{
					"id": "part-6",
					"name": "منظم 5 فولت",
					"fn": "تغذية المتحكم",
					"qty": 1,
					"alt": "AMS1117",
					"price": 1,
					"url": "",
					"required": true,
					"stage": "stage-5"
				},
				{
					"id": "part-7",
					"name": "مكثف 470µF",
					"fn": "تثبيت الجهد عند الإقلاع",
					"qty": 1,
					"price": 0.2,
					"url": "",
					"required": true,
					"stage": "stage-5"
				},
				{
					"id": "part-8",
					"name": "عجلات 32 ملم مع عجلة كروية",
					"fn": "الحركة والتوازن",
					"qty": 1,
					"alt": "طباعة العجلات",
					"price": 2,
					"url": "",
					"required": true,
					"stage": "stage-5"
				},
				{
					"id": "part-9",
					"name": "لوحة PCB مصنّعة",
					"fn": "تجميع الدارة",
					"qty": 1,
					"alt": "لوحة نحاسية مثقبة",
					"price": 3,
					"url": "",
					"required": false,
					"stage": "stage-5"
				}
			],
			"bundle": {
				"url": "",
				"size": "2.4 MB"
			},
			"files": [
				{
					"id": "file-1",
					"title": "كود المتحكم",
					"kind": "code",
					"format": "INO",
					"size": "6 KB",
					"version": "0.4",
					"desc": "قراءة الحساسات والمعايرة التلقائية وتحكم PID.",
					"contents": [
						"linerun.ino: الحلقة الرئيسية وضبط السرعة",
						"sensors.h: قراءة الحساسات والمعايرة",
						"pid.h: حساب التصحيح من الخطأ"
					],
					"stage": "stage-4",
					"url": "",
					"updated": "2026-11-18",
					"by": "karam"
				},
				{
					"id": "file-2",
					"title": "المخطط الكهربائي",
					"kind": "pcb",
					"format": "PDF",
					"size": "420 KB",
					"version": "0.2",
					"desc": "المخطط الكامل مع قيم القطع.",
					"contents": [
						"صفحة التغذية والمنظم",
						"صفحة مصفوفة الحساسات",
						"صفحة مشغّل المحركات"
					],
					"stage": "stage-5",
					"url": "",
					"updated": "2026-10-25",
					"by": "karam"
				},
				{
					"id": "file-3",
					"title": "ملفات تصنيع PCB (Gerber)",
					"kind": "pcb",
					"format": "ZIP",
					"size": "180 KB",
					"version": "0.1",
					"desc": "جاهزة للرفع إلى مصنّع الدارات بعد اعتماد النسخة الثانية.",
					"contents": [
						"طبقتا النحاس العليا والسفلى",
						"قناع اللحام والطباعة",
						"ملف الثقوب (Drill)"
					],
					"stage": "stage-5",
					"url": "",
					"updated": "2026-11-02",
					"by": "mais"
				},
				{
					"id": "file-4",
					"title": "هيكل الروبوت",
					"kind": "cad",
					"format": "STL",
					"size": "1.1 MB",
					"version": "0.3",
					"desc": "يُطبع بدون دعامات، ارتفاع الطبقة 0.2 ملم.",
					"contents": [
						"chassis.stl: الهيكل",
						"sensor-mount.stl: حامل الحساسات",
						"battery-clip.stl: مشبك البطارية"
					],
					"stage": "stage-5",
					"url": "",
					"updated": "2026-10-30",
					"by": "mais"
				},
				{
					"id": "file-6",
					"title": "ملف التصميم المصدري",
					"kind": "cad",
					"format": "F3D",
					"size": "640 KB",
					"version": "0.3",
					"desc": "النموذج القابل للتعديل في Fusion، لمن يريد تغيير المقاسات.",
					"contents": [
						"النموذج مع القيود والأبعاد",
						"مسافة الحساسات عن الأرض كمتغير"
					],
					"stage": "stage-5",
					"url": "",
					"updated": "2026-10-30",
					"by": "mais"
				},
				{
					"id": "file-5",
					"title": "دليل التجميع",
					"kind": "doc",
					"format": "DOCX",
					"size": "3.2 MB",
					"version": "0.1",
					"desc": "خطوات التجميع مع صور لكل مرحلة.",
					"contents": [
						"قائمة الأدوات",
						"12 خطوة مصوّرة",
						"فحص ما بعد التجميع"
					],
					"url": "",
					"updated": "2026-11-20",
					"by": "omar"
				}
			],
			"refs": [
				{
					"id": "ref-1",
					"title": "ورقة بيانات TCRT5000",
					"desc": "المرجع الرسمي للحساس: التيار والمسافة المثلى.",
					"url": "",
					"skill": "skill-2",
					"level": "متوسط",
					"time": "20 دقيقة",
					"updated": "2026-09-21",
					"by": "karam"
				},
				{
					"id": "ref-2",
					"title": "فهم PID بدون رياضيات معقدة",
					"desc": "مقال مبسّط يشرح Kp و Ki و Kd بأمثلة عملية.",
					"url": "",
					"skill": "skill-4",
					"level": "مبتدئ",
					"time": "15 دقيقة",
					"updated": "2026-10-08",
					"by": "karam"
				}
			],
			"issues": [
				{
					"id": "issue-1",
					"title": "اهتزاز الروبوت في المنعطفات",
					"stage": "stage-4",
					"status": "solved",
					"cause": "قيمة Kp مرتفعة مع غياب Kd تجعل الروبوت يبالغ في التصحيح.",
					"fix": "خفض Kp إلى 0.04 وإضافة Kd بقيمة 0.6 ثم رفع السرعة تدريجيًا."
				},
				{
					"id": "issue-2",
					"title": "إعادة تشغيل Arduino عند إقلاع المحركات",
					"stage": "stage-5",
					"status": "open",
					"cause": "انخفاض لحظي في جهد البطارية عند سحب المحركين تيار الإقلاع.",
					"fix": "قيد الاختبار: مكثف 470µF قرب المشغّل وتغذية منفصلة للمحركات."
				},
				{
					"id": "issue-3",
					"title": "قراءات الحساسات تتغير مع الإضاءة",
					"stage": "stage-3",
					"status": "solved",
					"cause": "حساسات الأشعة تحت الحمراء تلتقط ضوء الغرفة والشمس.",
					"fix": "معايرة تلقائية عند التشغيل: يمر الروبوت على الخط والأرضية فيحفظ أقل وأعلى قيمة لكل حساس."
				}
			],
			"skills": [
				{
					"id": "skill-1",
					"name": "لحام الحساسات والموصلات",
					"cat": "practical",
					"level": "beginner",
					"learn": "لحام أطراف الحساسات على اللوحة دون جسور ولا لحام بارد.",
					"lesson": {
						"title": "أساسيات اللحام للمبتدئين",
						"url": "",
						"min": 12
					},
					"pre": [
						"استخدام مكواة اللحام بأمان"
					],
					"uses": [
						"stage-5",
						"part-2",
						"file-5"
					],
					"updated": "2026-11-10",
					"by": "mais"
				},
				{
					"id": "skill-2",
					"name": "قراءة الـ Datasheet",
					"cat": "method",
					"level": "mid",
					"learn": "استخراج الجهد والتيار والمسافة المثلى من ورقة بيانات حساس.",
					"lesson": {
						"title": "كيف تقرأ ورقة بيانات",
						"url": "",
						"min": 20
					},
					"uses": [
						"stage-2",
						"ref-1",
						"part-2"
					],
					"updated": "2026-09-22",
					"by": "karam"
				},
				{
					"id": "skill-3",
					"name": "برمجة Arduino",
					"cat": "tech",
					"level": "beginner",
					"learn": "قراءة المداخل التناظرية وتشغيل المحركات بإشارة PWM.",
					"lesson": {
						"title": "أول برنامج Arduino",
						"url": "",
						"min": 15
					},
					"uses": [
						"stage-3",
						"file-1",
						"part-1"
					],
					"updated": "2026-09-30",
					"by": "karam"
				},
				{
					"id": "skill-4",
					"name": "التحكم PID",
					"cat": "tech",
					"level": "mid",
					"learn": "ضبط ثلاثة معاملات لتحويل الخطأ إلى تصحيح ناعم.",
					"lesson": {
						"title": "PID بالأمثلة",
						"url": "",
						"min": 25
					},
					"pre": [
						"برمجة Arduino",
						"أساسيات الجبر"
					],
					"uses": [
						"stage-4",
						"file-1",
						"issue-1",
						"ref-2"
					],
					"updated": "2026-10-12",
					"by": "karam"
				},
				{
					"id": "skill-5",
					"name": "معايرة الحساسات",
					"cat": "practical",
					"level": "mid",
					"learn": "تحديد قيم العتبة تلقائيًا ليعمل الروبوت تحت إضاءة مختلفة.",
					"lesson": {
						"title": "المعايرة التلقائية خطوة بخطوة",
						"url": "",
						"min": 10
					},
					"uses": [
						"stage-3",
						"issue-3",
						"file-1"
					],
					"updated": "2026-10-01",
					"by": "omar"
				},
				{
					"id": "skill-6",
					"name": "تصميم الدارات المطبوعة PCB",
					"cat": "design",
					"level": "mid",
					"learn": "رسم مخطط ولوحة بسيطة وتجهيز ملفات التصنيع.",
					"lesson": {
						"title": "أول لوحة في KiCad",
						"url": "",
						"min": 30
					},
					"pre": [
						"قراءة المخططات الكهربائية"
					],
					"uses": [
						"stage-5",
						"file-2",
						"file-3",
						"part-9"
					],
					"updated": "2026-10-22",
					"by": "mais"
				},
				{
					"id": "skill-7",
					"name": "التصميم الميكانيكي للهيكل",
					"cat": "design",
					"level": "beginner",
					"learn": "تصميم هيكل خفيف قابل للطباعة وتوزيع الوزن بين العجلات.",
					"lesson": {
						"title": "تصميم قطعة للطباعة",
						"url": "",
						"min": 20
					},
					"uses": [
						"stage-5",
						"file-4",
						"part-8"
					],
					"updated": "2026-10-31",
					"by": "mais"
				}
			],
			"threads": [
				{
					"id": "thread-1",
					"type": "issue",
					"title": "الروبوت يهتز في المنعطفات رغم ضبط Kp",
					"author": "ليث م.",
					"date": "2026-10-12",
					"status": "solved",
					"issue": "issue-1",
					"body": "ضبطت Kp على 0.1 ولا يزال الروبوت يتأرجح. ماذا أغيّر؟",
					"replies": [
						{
							"author": "karam",
							"role": "قائد المشروع",
							"body": "المشكلة غالبًا في Kd. أبقِ Kp عند 0.04 وأضف Kd بحدود 0.6 ثم زد السرعة تدريجيًا.",
							"tags": [
								"أكّده صاحب المشروع",
								"تم اختباره"
							]
						}
					]
				},
				{
					"id": "thread-2",
					"type": "question",
					"title": "هل يمكن استخدام L298N بدل TB6612FNG؟",
					"author": "رنا ك.",
					"date": "2026-10-20",
					"status": "solved",
					"body": "عندي L298N جاهز. هل يغني عن شراء TB6612FNG؟",
					"replies": [
						{
							"author": "karam",
							"role": "قائد المشروع",
							"body": "ممكن، لكنه يهدر نحو 2 فولت من الجهد ويسخن أكثر، فتصبح بطارية 2S ضرورية. TB6612 أنسب لهذا الحجم.",
							"tags": [
								"أكّده صاحب المشروع"
							]
						}
					]
				},
				{
					"id": "thread-3",
					"type": "consultation",
					"title": "أي بطارية أنسب لمضمار صغير؟",
					"author": "عمر ش.",
					"date": "2026-11-03",
					"status": "open",
					"body": "أريد تقليل الوزن مع بقاء زمن تشغيل معقول.",
					"replies": []
				},
				{
					"id": "thread-4",
					"type": "solution",
					"title": "مكثف 470µF يخفف إعادة التشغيل",
					"author": "omar",
					"date": "2026-11-18",
					"status": "open",
					"issue": "issue-2",
					"body": "بعد إضافة المكثف قرب المشغّل نزلت حالات إعادة التشغيل من 7 إلى 2 في 20 تشغيلًا. ما زلنا نختبر.",
					"replies": [
						{
							"author": "mais",
							"role": "عضو الفريق",
							"body": "سأجرب فصل تغذية المحركات عن المتحكم في اللوحة القادمة."
						}
					]
				},
				{
					"id": "thread-5",
					"type": "tip",
					"title": "عاير الحساسات قبل كل سباق",
					"author": "mais",
					"date": "2026-11-22",
					"body": "إذا تغيّرت إضاءة المكان فشغّل المعايرة من جديد. تستغرق 5 ثوانٍ فقط.",
					"replies": []
				}
			],
			"team": [
				{
					"member": "karam",
					"role": "قائد المشروع، الإلكترونيات والبرمجة",
					"gained": [
						{
							"name": "التحكم PID",
							"skill": "skill-4"
						},
						{
							"name": "تحليل الأخطاء"
						}
					],
					"contrib": [
						{
							"title": "كود التحكم والمعايرة",
							"type": "كود",
							"item": "file-1"
						},
						{
							"title": "المخطط الكهربائي",
							"type": "تصميم",
							"item": "file-2"
						},
						{
							"title": "برمجة التحكم PID",
							"type": "مرحلة",
							"item": "stage-4"
						}
					]
				},
				{
					"member": "mais",
					"role": "التصميم الميكانيكي واللوحة المطبوعة",
					"gained": [
						{
							"name": "تصميم PCB",
							"skill": "skill-6"
						},
						{
							"name": "الطباعة بدون دعامات",
							"skill": "skill-7"
						}
					],
					"contrib": [
						{
							"title": "هيكل الروبوت (STL)",
							"type": "تصميم",
							"item": "file-4"
						},
						{
							"title": "ملفات Gerber",
							"type": "تصميم",
							"item": "file-3"
						},
						{
							"title": "نصيحة المعايرة قبل كل سباق",
							"type": "مجتمع",
							"item": "thread-5"
						}
					]
				},
				{
					"member": "omar",
					"role": "الاختبار والتوثيق",
					"gained": [
						{
							"name": "الاختبار المنهجي"
						},
						{
							"name": "التوثيق التقني"
						}
					],
					"contrib": [
						{
							"title": "دليل التجميع",
							"type": "توثيق",
							"item": "file-5"
						},
						{
							"title": "اختبار المكثف 470µF",
							"type": "اختبار",
							"item": "thread-4"
						}
					]
				}
			]
		}
	}
};
