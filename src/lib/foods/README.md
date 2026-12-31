# Tabela de alimentos

`taco.json` traz 590 alimentos por 100 g de parte comestível: `[id, nome, categoria, kcal, proteína, carboidrato, gordura, medidas caseiras]`.

- **Composição:** Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição, NEPA/UNICAMP, 2011. "É permitida a reprodução total ou parcial do material, desde que seja citada a fonte."
- **Medidas caseiras:** IBGE, Pesquisa de Orçamentos Familiares 2008-2009, Tabela de Medidas Referidas para os Alimentos Consumidos no Brasil.
- **Ligação entre as duas tabelas:** projeto [taco-br-mcp](https://github.com/ianhudsonai/taco-br-mcp) 0.2.0, licença MIT, Copyright (c) 2026 Ian Hudson Vieira. O texto da licença está em `LICENSE-taco-br-mcp`.

Traço (`Tr`) virou 0. Ficaram de fora os alimentos sem energia ou macros publicados na TACO, como o leite de vaca integral: a Dra. Letícia cadastra esses pelo rótulo, em "Meus alimentos". Nos óleos, proteína e carboidrato não publicados contam como 0.
