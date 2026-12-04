import type { Locale } from "@/lib/i18n/context";

export interface GuideSection {
  heading: string;
  intro?: string;
  bullets: string[];
}

export interface GuideTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface RichGuideContent {
  subtitle: string;
  sections: GuideSection[];
  table: GuideTable;
  calloutTitle: string;
  calloutBody: string;
}

export type MaterialIconKey =
  | "shopping"
  | "clock"
  | "droplets"
  | "ruler"
  | "swap"
  | "plane";

export interface MaterialItem {
  id?: string;
  slug: string;
  icon: MaterialIconKey;
  isFree: boolean;
  allowedPlans: Array<"start-nutri" | "lc30" | "lc60">;
  readTimeMinutes: number;
  pagesLabel: Record<Locale, string>;
  formatBadge: Record<Locale, string>;
  category: Record<Locale, string>;
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  includedTopics: Record<Locale, string[]>;
  richGuide?: Record<Locale, RichGuideContent>;
}

export const DEFAULT_MATERIALS: MaterialItem[] = [
  {
    slug: "guia-compras-inteligentes",
    icon: "shopping",
    isFree: true,
    allowedPlans: ["start-nutri", "lc30", "lc60"],
    readTimeMinutes: 8,
    pagesLabel: {
      "pt-BR": "PDF · Manual + Tabela de Trocas",
      "en-US": "PDF · Handbook + Swaps Table",
      "es-ES": "PDF · Manual + Tabla de Cambios",
    },
    formatBadge: {
      "pt-BR": "Manual Prático PDF",
      "en-US": "Practical PDF Handbook",
      "es-ES": "Manual Práctico PDF",
    },
    category: {
      "pt-BR": "Rótulos & Supermercado",
      "en-US": "Labels & Groceries",
      "es-ES": "Etiquetas y Supermercado",
    },
    title: {
      "pt-BR": "Guia de Compras Inteligentes e Leitura de Rótulos",
      "en-US": "Smart Grocery Shopping & Label-Reading Handbook",
      "es-ES": "Guía de Compra Inteligente y Lectura de Etiquetas",
    },
    description: {
      "pt-BR":
        "Aprenda a decifrar listas de ingredientes em 30 segundos, identificar açúcares ocultos, escolher boas fontes proteicas e usar o quadro de trocas inteligentes por corredor.",
      "en-US":
        "Decode ingredient lists in 30 seconds, spot hidden added sugars, select quality proteins, and use an aisle-by-aisle smart swaps table.",
      "es-ES":
        "Aprende a descifrar etiquetas en 30 segundos, detectar azúcares ocultos, elegir buenas proteínas y aplicar la tabla de cambios inteligentes por pasillo.",
    },
    includedTopics: {
      "pt-BR": [
        "Regra dos 3 primeiros ingredientes e nomes ocultos do açúcar",
        "Quadro comparativo de trocas inteligentes no mercado",
        "Lista base dividida por 4 setores para economizar tempo",
      ],
      "en-US": [
        "First-3-ingredients rule & hidden sugar aliases",
        "Side-by-side smart grocery swap table",
        "4-aisle base list to shop faster with zero guesswork",
      ],
      "es-ES": [
        "Regla de los 3 primeros ingredientes y nombres ocultos del azúcar",
        "Tabla comparativa de cambios inteligentes en el súper",
        "Lista base dividida en 4 secciones para ahorrar tiempo",
      ],
    },
    richGuide: {
      "pt-BR": {
        subtitle:
          "Manual prático baseado em Bioquímica de Alimentos para fazer escolhas seguras no supermercado sem terrorismo nutricional.",
        sections: [
          {
            heading: "1. Como ler qualquer rótulo em 30 segundos",
            intro:
              "Antes de olhar promessas na frente da embalagem (fit, integral, zero), vire o produto e confira sempre dois pontos: a lista de ingredientes e a tabela por 100g.",
            bullets: [
              "Ordem decrescente: o primeiro ingrediente é o que aparece em maior quantidade. Se açúcar, xarope de glicose, maltodextrina ou gordura vegetal estiverem entre os 3 primeiros, trate como consumo eventual.",
              "Atenção aos disfarces do açúcar: sacarose, açúcar invertido, xarope de milho, dextrose e concentrado de suco têm impacto glicêmico semelhante ao açúcar refinado.",
              "Pães e massas integrais de verdade: o primeiro ingrediente precisa ser 'farinha de trigo integral' (não 'farinha enriquecida com ferro e ácido fólico').",
              "Fibras fazem diferença na saciedade: busque opções com pelo menos 3 g de fibra por porção em pães, granolas e biscoitos.",
            ],
          },
          {
            heading: "2. Estrutura do carrinho equilibrado (4 setores)",
            bullets: [
              "Hortifruti & Bioativos: escolha 3 frutas da estação + 2 folhas verde-escuras + 3 legumes variados (ricos em polifenóis, antioxidantes e fibras prebióticas).",
              "Proteínas principais e rápidas: combine cortes versáteis (peito/sobrecoxa sem pele, patinho, peixes) com opções de preparo em 2 minutos (ovos, iogurte natural integral ou desnatado de 2 ingredientes, queijo cottage, atum em água).",
              "Carboidratos de boa qualidade: arroz, feijão/lentilha, aveia em flocos, batata-inglesa ou doce, mandioca, cuscuz e pão de fermentação natural.",
              "Gorduras boas & sementes: azeite de oliva extravirgem em vidro escuro, abacate, castanhas sem sal, chia e linhaça dourada.",
            ],
          },
        ],
        table: {
          title: "3. Quadro de Trocas Inteligentes por Corredor",
          headers: ["Produto comum", "Troca mais nutritiva", "Por que vale a pena"],
          rows: [
            [
              "Iogurte saborizado com calda",
              "Iogurte natural (leite + fermento) + fruta fresca",
              "Reduz até 70% de açúcares adicionados e aumenta proteínas.",
            ],
            [
              "Granola tradicional açucarada",
              "Aveia em flocos + sementes + canela",
              "Mais beta-glucanas (fibras solúveis) e melhor controle glicêmico.",
            ],
            [
              "Suco de caixinha / néctar",
              "Fruta inteira ou água com gás + limão",
              "Preserva fibras e evita pico rápido de glicose e insulina.",
            ],
            [
              "Embutidos diários (peito de peru, presunto)",
              "Frango desfiado, ovos, atum ou queijo branco",
              "Menor teor de sódio, nitritos e aditivos conservantes.",
            ],
            [
              "Molhos prontos cremosos",
              "Azeite extravirgem + limão + ervas ou iogurte temperado",
              "Gorduras anti-inflamatórias e controle real das calorias.",
            ],
          ],
        },
        calloutTitle: "Nota de Bioquímica da Dra. Letícia",
        calloutBody:
          "Nenhum alimento isolado estraga sua saúde — o que define seus exames, energia e composição corporal é o padrão que se repete de segunda a segunda. Use este guia como bússola de praticidade, jamais como prisão alimentar.",
      },
      "en-US": {
        subtitle:
          "A practical Food-Biochemistry handbook to make confident supermarket choices free from food fear-mongering.",
        sections: [
          {
            heading: "1. How to read any food label in 30 seconds",
            intro:
              "Before trusting front-of-pack buzzwords (fit, natural, light), flip the package and inspect the ingredient list plus the per-100g column.",
            bullets: [
              "Descending weight order: the first 3 ingredients make up most of the product. If sugar, corn syrup, maltodextrin, or refined oils sit at the top, keep it occasional.",
              "Hidden sugar aliases: sucrose, invert sugar, dextrose, agave syrup, and concentrated fruit juice affect blood glucose similarly to table sugar.",
              "True whole grains: 'whole wheat flour' or 'whole oats' must appear first on the ingredient list.",
              "Fiber drives satiety: look for at least 3 g of dietary fiber per serving in breads, oats, and crackers.",
            ],
          },
          {
            heading: "2. The 4-aisle balanced cart",
            bullets: [
              "Produce & Bioactives: pick 3 seasonal fruits, 2 leafy greens, and 3 colorful vegetables rich in polyphenols and prebiotic fibers.",
              "Core & quick proteins: pair versatile cuts (poultry, lean beef, fish, tofu) with 2-minute staples (eggs, plain Greek yogurt, cottage cheese, canned tuna in water).",
              "Quality carbohydrates: rice, beans/lentils, rolled oats, potatoes, quinoa, and sourdough or whole-grain bread.",
              "Healthy fats & seeds: dark-glass extra-virgin olive oil, avocado, unsalted nuts, chia, and flaxseed.",
            ],
          },
        ],
        table: {
          title: "3. Smart Grocery Swaps Table",
          headers: ["Common item", "Smarter everyday swap", "Nutritional benefit"],
          rows: [
            [
              "Flavored sweetened yogurt",
              "Plain Greek yogurt + fresh berries",
              "Cuts up to 70% added sugar while boosting protein.",
            ],
            [
              "Sugary granola",
              "Rolled oats + chia/nuts + cinnamon",
              "Higher soluble fiber (beta-glucans) and steadier blood sugar.",
            ],
            [
              "Carton fruit juice / nectar",
              "Whole fruit or sparkling water + citrus",
              "Keeps natural fiber and avoids rapid glycemic spikes.",
            ],
            [
              "Daily deli meats",
              "Shredded chicken, eggs, tuna, or cottage cheese",
              "Lower sodium and fewer nitrite preservatives.",
            ],
            [
              "Creamy bottled dressings",
              "Extra-virgin olive oil + lemon + herbs",
              "Anti-inflammatory fats and clearer calorie control.",
            ],
          ],
        },
        calloutTitle: "Biochemistry Note from Dr. Letícia",
        calloutBody:
          "No single food ruins your health — your biomarkers, energy, and body composition reflect your consistent weekly pattern. Use this handbook for clarity and ease, never restriction.",
      },
      "es-ES": {
        subtitle:
          "Manual práctico basado en Bioquímica de los Alimentos para comprar con seguridad en el supermercado sin terrorismo nutricional.",
        sections: [
          {
            heading: "1. Cómo leer cualquier etiqueta en 30 segundos",
            intro:
              "Antes de fijarte en los reclamos frontales (fit, light, natural), gira el envase y revisa la lista de ingredientes y la tabla por 100 g.",
            bullets: [
              "Orden decreciente: los 3 primeros ingredientes representan casi todo el producto. Si el azúcar, jarabes o grasas refinadas lideran la lista, resérvalo para ocasiones puntuales.",
              "Nombres ocultos del azúcar: sacarosa, dextrosa, jarabe de glucosa, azúcar invertido o zumo concentrado impactan la glucemia de forma similar.",
              "Integrales de verdad: la 'harina integral' debe figurar como primer ingrediente.",
              "Fibra y saciedad: prioriza panes y cereales con al menos 3 g de fibra por ración.",
            ],
          },
          {
            heading: "2. Estructura del carro equilibrado (4 secciones)",
            bullets: [
              "Frutas, verduras y bioactivos: 3 frutas de temporada, 2 hojas verdes y 3 hortalizas variadas ricas en polifenoles y fibra prebiótica.",
              "Proteínas base y rápidas: combina carnes magras, pescado o legumbres con opciones listas en 2 minutos (huevos, yogur natural sin azúcar, queso fresco batido, atún al natural).",
              "Carbohidratos de calidad: arroz, legumbres, copos de avena, patata/boniato y pan integral de masa madre.",
              "Grasas saludables: aceite de oliva virgen extra, aguacate, frutos secos naturales, chía y lino.",
            ],
          },
        ],
        table: {
          title: "3. Tabla de Cambios Inteligentes por Pasillo",
          headers: ["Producto habitual", "Alternativa más nutritiva", "Por qué compensa"],
          rows: [
            [
              "Yogur azucarado de sabores",
              "Yogur natural (leche + fermentos) + fruta",
              "Reduce hasta un 70% de azúcar añadido y aporta más proteína.",
            ],
            [
              "Cereales o granola azucarada",
              "Copos de avena + semillas + canela",
              "Más fibra soluble (betaglucanos) y mejor control glucémico.",
            ],
            [
              "Zumos envasados / néctares",
              "Fruta entera o agua con gas y limón",
              "Conserva la fibra y evita picos rápidos de glucosa.",
            ],
            [
              "Embutidos diarios",
              "Pollo desmenuzado, huevos, atún o queso fresco",
              "Menos sodio y menos nitritos conservantes.",
            ],
            [
              "Salsas industriales cremosas",
              "AOVE + limón + hierbas o salsa de yogur",
              "Grasas cardiosaludables y mejor control calórico.",
            ],
          ],
        },
        calloutTitle: "Nota de Bioquímica de la Dra. Letícia",
        calloutBody:
          "Ningún alimento aislado arruina tu salud: lo que determina tus analíticas y resultados es el patrón que mantienes cada semana. Usa esta guía con flexibilidad y tranquilidad.",
      },
    },
  },
  {
    slug: "checklist-organizacao-semanal",
    icon: "clock",
    isFree: true,
    allowedPlans: ["start-nutri", "lc30", "lc60"],
    readTimeMinutes: 7,
    pagesLabel: {
      "pt-BR": "PDF · Roteiro 90 min + Validades",
      "en-US": "PDF · 90-Min Plan + Storage Table",
      "es-ES": "PDF · Plan 90 min + Conservación",
    },
    formatBadge: {
      "pt-BR": "Roteiro Cronometrado PDF",
      "en-US": "Timed Meal-Prep PDF",
      "es-ES": "Plan Cronometrado PDF",
    },
    category: {
      "pt-BR": "Rotina & Meal Prep",
      "en-US": "Routine & Meal Prep",
      "es-ES": "Rutina y Meal Prep",
    },
    title: {
      "pt-BR": "Plano de Organização Semanal (Meal Prep em 90 Minutos)",
      "en-US": "90-Minute Weekly Meal-Prep Playbook",
      "es-ES": "Plan de Organización Semanal (Meal Prep en 90 Minutos)",
    },
    description: {
      "pt-BR":
        "Roteiro cronometrado passo a passo para cozinhar a base da semana em 1h30 usando a matriz 2+2+2, com tabela de conservação segura na geladeira e freezer.",
      "en-US":
        "A timed 90-minute workflow using the 2+2+2 mix-and-match matrix, complete with a fridge and freezer storage safety chart.",
      "es-ES":
        "Hoja de ruta cronometrada de 90 minutos con la matriz 2+2+2 para combinar platos variados y tabla de conservación segura en nevera y congelador.",
    },
    includedTopics: {
      "pt-BR": [
        "Cronograma bloco a bloco (0 a 90 minutos na cozinha)",
        "Matriz 2+2+2: 8 combinações diferentes sem enjoar",
        "Tabela de conservação na geladeira e no congelador",
      ],
      "en-US": [
        "Step-by-step 0 to 90-minute kitchen timeline",
        "2+2+2 matrix: 8 varied meals without boredom",
        "Fridge & freezer shelf-life reference table",
      ],
      "es-ES": [
        "Cronograma por bloques (de 0 a 90 minutos)",
        "Matriz 2+2+2: 8 combinaciones variadas sin aburrirte",
        "Tabla de conservación en nevera y congelador",
      ],
    },
    richGuide: {
      "pt-BR": {
        subtitle:
          "Método prático para quem tem rotina corrida e precisa comer bem a semana inteira sem passar horas no fogão todos os dias.",
        sections: [
          {
            heading: "1. Cronograma cronometrado de 90 minutos",
            intro:
              "O segredo do meal prep leve não é montar 14 marmitas idênticas, mas preparar bases neutras em paralelo usando forno + fogão + bancada ao mesmo tempo.",
            bullets: [
              "Minutos 0 a 15 — Higienização: deixe folhas e frutas de molho em solução sanitizante (hipoclorito próprio para alimentos), enxágue, centrifugue bem e guarde com papel-toalha.",
              "Minutos 15 a 45 — Forno e panela juntos: coloque legumes picados para assar com azeite e ervas enquanto cozinha arroz/quinoa e a proteína principal (ex.: frango para desfiar ou carne moída).",
              "Minutos 45 a 75 — Segunda proteína e ovos: cozinhe 6 a 8 ovos para lanches rápidos e finalize a segunda proteína com tempero diferente (ex.: cúrcuma/limão ou páprica/alho).",
              "Minutos 75 a 90 — Resfriamento e potes: espere amornar antes de tampar (evita condensação que estraga os alimentos) e organize por ordem de consumo na geladeira.",
            ],
          },
          {
            heading: "2. Matriz 2+2+2 (variedade real sem enjoar)",
            bullets: [
              "2 Proteínas base: ex. frango desfiado neutro + carne moída refogada (ou tofu grelhado / peixe).",
              "2 Carboidratos base: ex. arroz branco ou integral + purê de abóbora ou batata assada.",
              "2 Complementos frescos: salada higienizada + 1 legume assado ou feijão/lentilha cozida.",
              "Toque final na hora: varie o sabor em 10 segundos com molho de iogurte, pesto, limão, gergelim, vinagrete ou páprica defumada.",
            ],
          },
        ],
        table: {
          title: "3. Tabela de Conservação Segura (Geladeira x Freezer)",
          headers: ["Grupo de alimento", "Geladeira (4 °C)", "Freezer (-18 °C)", "Dica de textura"],
          rows: [
            ["Folhas lavadas e secas", "4 a 5 dias", "Não congelar", "Intercale papel-toalha seco no pote."],
            ["Frango / carne cozida", "3 a 4 dias", "Até 60 dias", "Congele em porções individuais com pouco caldo."],
            ["Peixes grelhados/assados", "2 dias", "Até 30 dias", "Prefira preparar fresco ou congelar cru temperado."],
            ["Arroz e leguminosas", "4 dias", "Até 90 dias", "Adicione 1 colher de água ao reaquecer."],
            ["Legumes assados", "3 a 4 dias", "Até 30 dias", "Retire al dente para não ficarem moles ao aquecer."],
          ],
        },
        calloutTitle: "Kit Anti-Imprevisto (Lanches de 2 minutos)",
        calloutBody:
          "Deixe sempre visíveis na altura dos olhos na geladeira: ovos cozidos, iogurte natural, frutas já lavadas e potinhos com 25 g de castanhas. Quando a fome aperta após um dia cansativo, o que decide sua escolha é o que está mais fácil de pegar.",
      },
      "en-US": {
        subtitle:
          "A realistic system for busy schedules so you can eat consistently well all week without cooking from scratch every night.",
        sections: [
          {
            heading: "1. The 90-minute parallel kitchen timeline",
            intro:
              "Stress-free meal prep is not 14 identical containers — it is prepping neutral building blocks in parallel across oven, stove, and counter.",
            bullets: [
              "Min 0–15 — Wash & dry produce: rinse leafy greens and fruit thoroughly, spin completely dry, and store lined with paper towels.",
              "Min 15–45 — Oven + stove together: roast chopped vegetables with olive oil and herbs while simmering grains and cooking your primary protein.",
              "Min 45–75 — Second protein & boiled eggs: prepare 6–8 eggs for quick snacks and season your second protein with a contrasting flavor profile.",
              "Min 75–90 — Cool & store: let warm dishes steam off before sealing lids (prevents condensation) and arrange containers by eat-first order.",
            ],
          },
          {
            heading: "2. The 2+2+2 mix-and-match matrix",
            bullets: [
              "2 Core proteins: e.g., lightly seasoned shredded chicken + lean ground beef (or grilled tofu/fish).",
              "2 Smart carb bases: e.g., rice + roasted sweet potato or squash.",
              "2 Fresh sides: pre-washed greens + 1 roasted vegetable or cooked beans/lentils.",
              "10-second flavor rotation: switch meals daily with yogurt-herb sauce, lemon, salsa, sesame seeds, or smoked paprika.",
            ],
          },
        ],
        table: {
          title: "3. Safe Storage Chart (Fridge vs. Freezer)",
          headers: ["Food group", "Fridge (4 °C)", "Freezer (-18 °C)", "Texture tip"],
          rows: [
            ["Washed & dried greens", "4–5 days", "Do not freeze", "Line container with dry paper towels."],
            ["Cooked chicken / beef", "3–4 days", "Up to 60 days", "Freeze in single portions with light broth."],
            ["Cooked fish", "2 days", "Up to 30 days", "Best cooked fresh or frozen raw marinated."],
            ["Rice & legumes", "4 days", "Up to 90 days", "Add 1 tbsp water when reheating."],
            ["Roasted vegetables", "3–4 days", "Up to 30 days", "Slightly undercook so they reheat crisp."],
          ],
        },
        calloutTitle: "2-Minute Emergency Snack Kit",
        calloutBody:
          "Keep boiled eggs, plain yogurt, washed fruit, and pre-portioned nuts at eye level in your fridge. After an exhausting day, convenience beats willpower — make the nutritious choice the easiest one to grab.",
      },
      "es-ES": {
        subtitle:
          "Método realista para semanas intensas: come bien de lunes a domingo sin pasar horas cocinando cada tarde.",
        sections: [
          {
            heading: "1. Cronograma de 90 minutos en paralelo",
            intro:
              "El meal prep ligero no consiste en repetir el mismo táper 10 veces, sino en preparar bases neutras combinando horno, fogón y encimera.",
            bullets: [
              "Min 0–15 — Lavado y secado: lava verduras y fruta, centrifuga muy bien las hojas verdes y guárdalas con papel absorbente.",
              "Min 15–45 — Horno y olla a la vez: asa verduras con AOVE y especias mientras cueces arroz/quinoa y la primera proteína.",
              "Min 45–75 — Segunda proteína y huevos: cuece 6–8 huevos para tentempiés rápidos y cocina una segunda proteína con especias distintas.",
              "Min 75–90 — Enfriado y orden: deja templar antes de cerrar tapas (evita condensación) y coloca primero lo que se consume antes.",
            ],
          },
          {
            heading: "2. Matriz 2+2+2 (8 combinaciones sin aburrirte)",
            bullets: [
              "2 Proteínas base: p. ej. pollo desmenuzado + carne picada magra (o tofu/pescado).",
              "2 Carbohidratos base: p. ej. arroz + patata o calabaza asada.",
              "2 Acompañamientos: ensalada lavada + verdura asada o legumbre cocida.",
              "Toque final en 10 segundos: cambia el plato con limón, salsa de yogur, pimentón ahumado, pesto o sésamo.",
            ],
          },
        ],
        table: {
          title: "3. Tabla de Conservación Segura (Nevera vs. Congelador)",
          headers: ["Grupo de alimento", "Nevera (4 °C)", "Congelador (-18 °C)", "Truco de textura"],
          rows: [
            ["Hojas verdes secas", "4–5 días", "No congelar", "Intercala papel absorbente seco."],
            ["Pollo / carne cocinada", "3–4 días", "Hasta 60 días", "Congela en raciones individuales."],
            ["Pescado cocinado", "2 días", "Hasta 30 días", "Mejor recién hecho o congelado crudo marinado."],
            ["Arroz y legumbres", "4 días", "Hasta 90 días", "Añade 1 cucharada de agua al recalentar."],
            ["Verduras asadas", "3–4 días", "Hasta 30 días", "Sácalas al dente para que no se ablanden."],
          ],
        },
        calloutTitle: "Kit Antiemergencias (2 minutos)",
        calloutBody:
          "Mantén siempre a la altura de los ojos huevos cocidos, yogur natural, fruta lavada y puñados de frutos secos. En días agotadores decide la comodidad: haz fácil lo saludable.",
      },
    },
  },
  {
    slug: "guia-fome-saciedade-hidratacao",
    icon: "droplets",
    isFree: true,
    allowedPlans: ["start-nutri", "lc30", "lc60"],
    readTimeMinutes: 9,
    pagesLabel: {
      "pt-BR": "PDF · Escala 1–10 + Diário 7 Dias",
      "en-US": "PDF · 1–10 Scale + 7-Day Log",
      "es-ES": "PDF · Escala 1–10 + Diario 7 Días",
    },
    formatBadge: {
      "pt-BR": "Ferramenta Clínica PDF",
      "en-US": "Clinical Workbook PDF",
      "es-ES": "Cuaderno Clínico PDF",
    },
    category: {
      "pt-BR": "Bioquímica & Comportamento",
      "en-US": "Biochemistry & Behavior",
      "es-ES": "Bioquímica y Conducta",
    },
    title: {
      "pt-BR": "Mapa de Fome, Saciedade, Glicemia e Hidratação",
      "en-US": "Hunger, Satiety, Glycemia & Hydration Workbook",
      "es-ES": "Cuaderno de Hambre, Saciedad, Glucemia e Hidratación",
    },
    description: {
      "pt-BR":
        "Entenda pela bioquímica por que a fome aperta à noite, aplique a Escala Clínica 1–10, calcule sua meta diária de água e use o mini-diário de 7 dias pronto para preencher.",
      "en-US":
        "Understand the biochemistry behind evening cravings, use the 1–10 Clinical Hunger Scale, calculate your hydration target, and print the 7-day tracking log.",
      "es-ES":
        "Comprende desde la bioquímica por qué aumenta el hambre por la noche, aplica la Escala Clínica 1–10, calcula tu hidratación y completa el diario de 7 días.",
    },
    includedTopics: {
      "pt-BR": [
        "Por que a fome aperta no fim do dia (explicação bioquímica)",
        "Escala clínica de fome e saciedade (níveis 1 a 10)",
        "Tabela de meta de água por peso + Diário de 7 dias",
      ],
      "en-US": [
        "Why evening cravings happen (biochemical view)",
        "Clinical Hunger & Satiety Scale (levels 1–10)",
        "Weight-based hydration table + printable 7-day log",
      ],
      "es-ES": [
        "Por qué aparece el hambre nocturna (visión bioquímica)",
        "Escala clínica de hambre y saciedad (niveles 1–10)",
        "Meta de agua por peso + Diario imprimible de 7 días",
      ],
    },
    richGuide: {
      "pt-BR": {
        subtitle:
          "Caderno clínico prático para melhorar sua percepção corporal, estabilizar energia ao longo do dia e criar constância sem culpa.",
        sections: [
          {
            heading: "1. Por que a fome costuma apertar à noite? (Visão Bioquímica)",
            intro:
              "Muita gente acredita que beliscar à noite é 'falta de disciplina', mas na prática clínica quase sempre existe uma causa fisiológica clara:",
            bullets: [
              "Subalimentação diurna: pular café da manhã ou almoçar pouca proteína derruba sinais de saciedade (GLP-1, PYY e colecistocinina) e eleva grelina no fim da tarde.",
              "Montanha-russa glicêmica: lanches só com carboidrato refinado geram pico rápido seguido de queda de glicose, disparando vontade de doce horas depois.",
              "Sono curto e estresse elevado: noites mal dormidas elevam cortisol e reduzem leptina, aumentando a busca cerebral por alimentos altamente palatáveis.",
              "Trio da saciedade em cada refeição principal: 1 fonte proteica + 1 fonte de fibra/volume vegetal + 1 carboidrato equilibrado.",
            ],
          },
          {
            heading: "2. Escala Clínica de Fome e Saciedade (1 a 10)",
            bullets: [
              "Níveis 1–2 (Fome extrema / fraqueza): risco alto de comer rápido demais e exagerar. Evite chegar aqui.",
              "Níveis 3–4 (Fome física moderada): MOMENTO IDEAL para iniciar sua refeição com calma.",
              "Níveis 5–6 (Neutro / começando a satisfazer): faça uma pausa de 2 minutos para perceber o ritmo da mastigação.",
              "Nível 7 (Confortavelmente saciado): PONTO IDEAL para encerrar — leveza, energia e sem estufamento.",
              "Níveis 8–10 (Cheio / desconforto): sinal de que houve pressa ou excesso de restrição antes.",
            ],
          },
          {
            heading: "3. Cálculo de Hidratação Diária",
            bullets: [
              "Referência inicial: multiplique seu peso corporal (kg) por 35 ml (ex.: 60 kg × 35 ml = 2,1 litros/dia; 75 kg × 35 ml = 2,6 litros/dia).",
              "Dias de treino intenso ou clima quente (como Belém/Norte): acrescente 400 a 600 ml por hora de exercício.",
              "Estratégia simples: 1 copo ao acordar + 1 garrafa na mesa de trabalho + 1 copo antes de cada refeição principal.",
            ],
          },
        ],
        table: {
          title: "4. Mini-Diário de Percepção — 7 Dias (Imprima ou anote)",
          headers: ["Dia", "Água (L)", "Fome antes (1-10)", "Saciedade pós (1-10)", "Energia / Sono"],
          rows: [
            ["Dia 1", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Dia 2", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Dia 3", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Dia 4", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Dia 5", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Dia 6", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Dia 7", "___ L", "___ / 10", "___ / 10", "_________________"],
          ],
        },
        calloutTitle: "Quer levar esse acompanhamento para o próximo nível?",
        calloutBody:
          "Se você preencheu este diário por 7 dias, já tem dados valiosos para uma consulta individualizada! No LC30 e no LC60 analisamos seus sinais clínicos, exames e rotina juntos para montar sua estratégia sob medida.",
      },
      "en-US": {
        subtitle:
          "A clinical self-awareness workbook to stabilize daily energy, curb evening cravings, and build effortless consistency.",
        sections: [
          {
            heading: "1. Why do cravings spike at night? (Biochemical perspective)",
            intro:
              "Evening snacking is rarely about willpower — clinically, it usually stems from predictable physiological patterns earlier in the day:",
            bullets: [
              "Daytime under-eating: skipping breakfast or eating low-protein lunches blunts satiety hormones (GLP-1, PYY, CCK) and drives ghrelin up by late afternoon.",
              "Blood-sugar roller coaster: refined-carb-only snacks cause a sharp peak followed by a dip that triggers intense sweet cravings.",
              "Short sleep & high stress: poor sleep raises cortisol and lowers leptin, pushing the brain toward hyper-palatable foods.",
              "The Satiety Trio at main meals: pair protein + fiber/vegetable volume + balanced carbohydrates.",
            ],
          },
          {
            heading: "2. Clinical Hunger & Satiety Scale (1–10)",
            bullets: [
              "Levels 1–2 (Ravenous / weak): high risk of eating too fast and overshooting. Avoid waiting this long.",
              "Levels 3–4 (Gentle physical hunger): IDEAL WINDOW to begin a calm meal.",
              "Levels 5–6 (Neutral / approaching satisfaction): pause briefly to notice pace and taste.",
              "Level 7 (Comfortably satisfied): IDEAL STOP POINT — energized and light, never stuffed.",
              "Levels 8–10 (Overfull / sluggish): feedback to slow down or eat more evenly earlier in the day.",
            ],
          },
          {
            heading: "3. Daily Hydration Formula",
            bullets: [
              "Starting baseline: multiply body weight (kg) × 35 mL (e.g., 60 kg → 2.1 L/day; 75 kg → 2.6 L/day).",
              "Training or warm climates: add 400–600 mL per hour of exercise.",
              "Easy habit anchor: 1 glass upon waking + 1 refillable bottle at your desk + 1 glass before main meals.",
            ],
          },
        ],
        table: {
          title: "4. 7-Day Awareness Log (Print & Track)",
          headers: ["Day", "Water (L)", "Pre-meal (1-10)", "Post-meal (1-10)", "Energy / Sleep"],
          rows: [
            ["Day 1", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Day 2", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Day 3", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Day 4", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Day 5", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Day 6", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Day 7", "___ L", "___ / 10", "___ / 10", "_________________"],
          ],
        },
        calloutTitle: "Ready for individualized clinical guidance?",
        calloutBody:
          "Tracking these 7 days already reveals key patterns! Inside LC30 and LC60 we combine your lab exams, symptoms, and daily schedule to design a nutrition strategy built specifically for your metabolism.",
      },
      "es-ES": {
        subtitle:
          "Cuaderno clínico práctico para estabilizar tu energía diaria, reducir el picoteo nocturno y ganar constancia sin culpa.",
        sections: [
          {
            heading: "1. ¿Por qué aumenta el hambre por la noche? (Visión Bioquímica)",
            intro:
              "Picar por la noche rara vez es falta de fuerza de voluntad; en consulta casi siempre responde a causas fisiológicas previas:",
            bullets: [
              "Comer poco durante el día: saltarse comidas o tomar poca proteína reduce hormonas de saciedad (GLP-1, PYY, CCK) y dispara la grelina por la tarde.",
              "Montaña rusa glucémica: meriendas solo de harinas o azúcares generan subidas y bajadas rápidas que activan el deseo de dulce.",
              "Falta de sueño y estrés: dormir poco eleva el cortisol y reduce la leptina, aumentando la búsqueda de ultraprocesados.",
              "Trío de la saciedad: combina proteína + fibra/verdura + carbohidrato equilibrado en cada comida principal.",
            ],
          },
          {
            heading: "2. Escala Clínica de Hambre y Saciedad (1 a 10)",
            bullets: [
              "Niveles 1–2 (Hambre extrema): alto riesgo de comer deprisa y en exceso. Procura no llegar a este punto.",
              "Niveles 3–4 (Hambre física moderada): MOMENTO IDEAL para empezar a comer con calma.",
              "Niveles 5–6 (Neutro): haz una pequeña pausa para percibir tu ritmo.",
              "Nivel 7 (Cómodamente saciado): PUNTO IDEAL para terminar — energía y ligereza sin pesadez.",
              "Niveles 8–10 (Pesadez): señal útil para repartir mejor las comidas el día siguiente.",
            ],
          },
          {
            heading: "3. Cálculo de Hidratación Diaria",
            bullets: [
              "Referencia base: multiplica tu peso (kg) × 35 ml (ej.: 60 kg → 2,1 L/día; 75 kg → 2,6 L/día).",
              "Entrenamiento o calor intenso: suma 400–600 ml por hora de ejercicio.",
              "Hábito sencillo: 1 vaso al despertar + botella visible en tu mesa + 1 vaso antes de cada comida principal.",
            ],
          },
        ],
        table: {
          title: "4. Mini-Diario de 7 Días (Imprime y registra)",
          headers: ["Día", "Agua (L)", "Hambre antes", "Saciedad tras", "Energía / Sueño"],
          rows: [
            ["Día 1", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Día 2", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Día 3", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Día 4", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Día 5", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Día 6", "___ L", "___ / 10", "___ / 10", "_________________"],
            ["Día 7", "___ L", "___ / 10", "___ / 10", "_________________"],
          ],
        },
        calloutTitle: "¿Quieres un plan clínico a tu medida?",
        calloutBody:
          "Tras 7 días de registro ya tendrás pistas muy valiosas. En LC30 y LC60 analizamos tus síntomas, analíticas y rutina para construir una pauta totalmente adaptada a tu metabolismo.",
      },
    },
  },
  {
    slug: "guia-avaliacao-fisica-fotos-medidas",
    icon: "ruler",
    isFree: false,
    allowedPlans: ["lc30", "lc60"],
    readTimeMinutes: 8,
    pagesLabel: {
      "pt-BR": "PDF Exclusivo · Protocolo Visual",
      "en-US": "Exclusive PDF · Visual Protocol",
      "es-ES": "PDF Exclusivo · Protocolo Visual",
    },
    formatBadge: {
      "pt-BR": "Protocolo Clínico",
      "en-US": "Clinical Protocol",
      "es-ES": "Protocolo Clínico",
    },
    category: {
      "pt-BR": "Avaliação Corporal Online",
      "en-US": "Remote Body Assessment",
      "es-ES": "Valoración Corporal Online",
    },
    title: {
      "pt-BR": "Guia Oficial de Avaliação Física por Fotos e Medidas",
      "en-US": "Official Photo & Body-Measurement Assessment Guide",
      "es-ES": "Guía Oficial de Valoración Física por Fotos y Medidas",
    },
    description: {
      "pt-BR":
        "Protocolo padronizado de iluminação, distância, postura e pontos anatômicos de fita métrica para acompanhar sua evolução com precisão nos ciclos de 30 e 60 dias.",
      "en-US":
        "Standardized lighting, distance, posture, and tape-measure anatomical landmarks to track your body composition accurately across 30- and 60-day cycles.",
      "es-ES":
        "Protocolo estandarizado de iluminación, distancia, postura y puntos anatómicos de cinta métrica para seguir tu evolución en ciclos de 30 y 60 días.",
    },
    includedTopics: {
      "pt-BR": [
        "Padronização de luz, ângulo e horário das fotos",
        "Pontos exatos de cintura, abdômen, quadril, braço e coxa",
        "Comparativo evolutivo de 30 e 60 dias no acompanhamento",
      ],
      "en-US": [
        "Standardized lighting, angle & timing guidelines",
        "Exact waist, abdomen, hip, arm & thigh landmarks",
        "30- and 60-day progress comparison framework",
      ],
      "es-ES": [
        "Estandarización de luz, ángulo y horario",
        "Puntos exactos de cintura, abdomen, cadera, brazo y muslo",
        "Comparativa evolutiva de 30 y 60 días",
      ],
    },
  },
  {
    slug: "manual-substituicoes-dietsystem",
    icon: "swap",
    isFree: false,
    allowedPlans: ["start-nutri", "lc30", "lc60"],
    readTimeMinutes: 10,
    pagesLabel: {
      "pt-BR": "PDF Exclusivo · Guia do App",
      "en-US": "Exclusive PDF · App Guide",
      "es-ES": "PDF Exclusivo · Guía de la App",
    },
    formatBadge: {
      "pt-BR": "Material de Apoio",
      "en-US": "Support Guide",
      "es-ES": "Material de Apoyo",
    },
    category: {
      "pt-BR": "Aplicativo DietSystem",
      "en-US": "DietSystem App",
      "es-ES": "Aplicación DietSystem",
    },
    title: {
      "pt-BR": "Manual de Substituições Inteligentes no DietSystem",
      "en-US": "Smart Food-Swaps Manual for DietSystem",
      "es-ES": "Manual de Equivalencias Inteligentes en DietSystem",
    },
    description: {
      "pt-BR":
        "Como navegar pelas listas de equivalência do aplicativo para variar o cardápio todos os dias sem comprometer proteínas, calorias ou resposta metabólica.",
      "en-US":
        "How to navigate the app’s food-swap lists to enjoy daily menu variety without compromising protein targets, calories, or metabolic balance.",
      "es-ES":
        "Cómo utilizar las listas de equivalencias de la app para variar tus comidas cada día sin alterar proteínas, calorías ni respuesta metabólica.",
    },
    includedTopics: {
      "pt-BR": [
        "Como pesar alimentos crus x cozidos corretamente",
        "Trocas equivalentes para café da manhã, almoço e janta",
        "Ajustes rápidos quando falta um ingrediente em casa",
      ],
      "en-US": [
        "Raw vs. cooked portion weighing rules",
        "Balanced swaps for breakfast, lunch, and dinner",
        "Quick fixes when an ingredient runs out at home",
      ],
      "es-ES": [
        "Cómo pesar alimentos en crudo frente a cocinados",
        "Intercambios equilibrados para desayuno, comida y cena",
        "Ajustes rápidos cuando falta algún ingrediente en casa",
      ],
    },
  },
  {
    slug: "estrategias-fora-de-casa-viagens",
    icon: "plane",
    isFree: false,
    allowedPlans: ["start-nutri", "lc30", "lc60"],
    readTimeMinutes: 9,
    pagesLabel: {
      "pt-BR": "PDF Exclusivo · Vida Social",
      "en-US": "Exclusive PDF · Social Life",
      "es-ES": "PDF Exclusivo · Vida Social",
    },
    formatBadge: {
      "pt-BR": "Guia Avançado",
      "en-US": "Advanced Guide",
      "es-ES": "Guía Avanzada",
    },
    category: {
      "pt-BR": "Restaurantes & Viagens",
      "en-US": "Dining Out & Travel",
      "es-ES": "Restaurantes y Viajes",
    },
    title: {
      "pt-BR": "Estratégias para Refeições Fora de Casa e Viagens",
      "en-US": "Dining Out & Travel Nutrition Strategies",
      "es-ES": "Estrategias para Comer Fuera y Viajes",
    },
    description: {
      "pt-BR":
        "Orientações práticas para restaurantes, eventos sociais, festas e viagens — mantendo seus resultados com leveza, autonomia e zero culpa.",
      "en-US":
        "Practical playbooks for restaurants, social events, and travel — protecting your progress with autonomy and zero food guilt.",
      "es-ES":
        "Pautas prácticas para restaurantes, celebraciones y viajes — manteniendo tus resultados con autonomía y sin culpas.",
    },
    includedTopics: {
      "pt-BR": [
        "Como montar um bom prato em buffet por quilo ou à la carte",
        "Lanches portáteis para aeroportos e estradas",
        "Como retomar a rotina no dia seguinte sem compensações extremas",
      ],
      "en-US": [
        "Building balanced plates at buffets & restaurants",
        "Portable snacks for flights and road trips",
        "Returning to routine the next day without extreme compensation",
      ],
      "es-ES": [
        "Cómo componer un buen plato en bufé o restaurante",
        "Snacks portátiles para vuelos y trayectos largos",
        "Cómo retomar la rutina al día siguiente sin compensaciones extremas",
      ],
    },
  },
];
