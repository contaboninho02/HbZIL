import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { sanitizeHtml } from "@/lib/sanitize";

const HOVERBOARD_65_TEXT = `
<h2>Hoverboard Smart 6,5” com Bluetooth, LED e Autoequilíbrio</h2>
<p>Tecnologia, diversão e liberdade em um só produto. O Hoverboard Smart 6,5” foi desenvolvido para proporcionar movimentos suaves, maior estabilidade e uma experiência divertida para usuários iniciantes ou experientes.</p>
<p>Seu sistema de autoequilíbrio inteligente auxilia na adaptação e facilita o controle dos movimentos. Basta posicionar os pés sobre a plataforma e inclinar o corpo levemente para movimentar, virar ou realizar giros de até 360°.</p>
<p>Com Bluetooth integrado, você pode conectar o celular e ouvir suas músicas favoritas enquanto se diverte. A iluminação em LED complementa o visual moderno do hoverboard e proporciona ainda mais destaque durante o uso.</p>
<h3>Principais benefícios</h3>
<ul>
  <li>Sistema de autoequilíbrio inteligente</li>
  <li>Rodas de 6,5 polegadas</li>
  <li>Bluetooth integrado</li>
  <li>Iluminação em LED</li>
  <li>Plataforma antiderrapante</li>
  <li>Indicador de bateria</li>
  <li>Movimentos e giros em 360°</li>
  <li>Estrutura resistente</li>
  <li>Bolsa para transporte incluída</li>
  <li>Carregador bivolt</li>
</ul>
<h3>Especificações técnicas</h3>
<ul>
  <li>Velocidade máxima: até 12 km/h</li>
  <li>Peso suportado: de 20 kg a 100 kg</li>
  <li>Potência: 700 W</li>
  <li>Bateria: lítio 36 V, 4,4 Ah</li>
  <li>Tempo de carregamento: aproximadamente 60 a 120 minutos</li>
  <li>Tensão do carregador: bivolt automático, 90–240 V</li>
  <li>Peso do produto: aproximadamente 6,2 kg</li>
  <li>Dimensões: 59 × 18 × 16 cm</li>
  <li>Rodas: 6,5 polegadas</li>
  <li>Proteção: IP54 contra poeira e respingos</li>
</ul>
<h3>Conteúdo da embalagem</h3>
<ul>
  <li>1 Hoverboard Smart 6,5”</li>
  <li>1 carregador bivolt</li>
  <li>1 bolsa para transporte</li>
  <li>1 manual do usuário</li>
</ul>
<p><em>A velocidade e o desempenho podem variar conforme o peso do usuário, nível da bateria, inclinação e condições do terreno. Para uma experiência mais segura, utilize capacete e equipamentos de proteção. Evite chuva intensa, superfícies molhadas e contato direto com água.</em></p>
`;

const HOVERBOARD_10_TEXT = `
<h2>Hoverboard Smart 10” com Bluetooth, LED e Autoequilíbrio</h2>
<p>Mais estabilidade, conforto e diversão para seus momentos de lazer. O Hoverboard Smart 10” combina tecnologia, design moderno e rodas maiores para proporcionar uma condução mais suave em diferentes tipos de superfície.</p>
<p>Seu sistema de autoequilíbrio inteligente auxilia na adaptação aos movimentos, tornando o controle mais simples para iniciantes e usuários experientes. Basta posicionar os pés na plataforma antiderrapante e inclinar o corpo suavemente para avançar, recuar, virar ou realizar movimentos em até 360°.</p>
<p>As rodas de 10 polegadas oferecem maior aderência e ajudam a absorver melhor as irregularidades do terreno. O modelo também conta com Bluetooth integrado, permitindo conectar o celular e ouvir suas músicas favoritas durante o passeio.</p>
<p>A iluminação frontal e superior em LED completa o visual moderno do hoverboard, enquanto o indicador de bateria ajuda a acompanhar o nível de carga durante o uso.</p>
<h3>Principais benefícios</h3>
<ul>
  <li>Sistema de autoequilíbrio inteligente</li>
  <li>Rodas grandes de 10 polegadas</li>
  <li>Bluetooth integrado para reprodução de músicas</li>
  <li>Iluminação frontal e superior em LED</li>
  <li>Plataforma antiderrapante</li>
  <li>Indicador de nível da bateria</li>
  <li>Movimentos e giros em 360°</li>
  <li>Estrutura reforçada e resistente</li>
  <li>Bolsa para transporte incluída</li>
  <li>Carregador bivolt automático</li>
</ul>
<h3>Especificações técnicas</h3>
<ul>
  <li>Velocidade máxima: até 12 km/h</li>
  <li>Peso suportado: de 20 kg a 100 kg</li>
  <li>Potência: 700 W</li>
  <li>Bateria: lítio 36 V, 4,4 Ah — 158,4 Wh</li>
  <li>Tempo de carregamento: aproximadamente 60 a 120 minutos</li>
  <li>Carregador: bivolt automático, AC 90–240 V, 50–60 Hz</li>
  <li>Peso do produto: aproximadamente 8,8 kg</li>
  <li>Dimensões: 60 × 18,5 × 18,5 cm</li>
  <li>Rodas: 10 polegadas</li>
  <li>Proteção: IP54 contra poeira e respingos</li>
  <li>Garantia informada: 12 meses</li>
</ul>
<h3>Conteúdo da embalagem</h3>
<ul>
  <li>1 Hoverboard Smart Balance Wheel 10”</li>
  <li>1 carregador bivolt</li>
  <li>1 bolsa para transporte</li>
  <li>1 manual do usuário</li>
</ul>
<h3>Orientações importantes</h3>
<p><em>O desempenho e a velocidade podem variar conforme o peso do usuário, nível da bateria, inclinação e condições do terreno. Apesar da proteção IP54 contra poeira e respingos, o produto não deve ser utilizado sob chuva intensa, em locais alagados ou submerso em água.</em></p>
`;

const HOVERBOARD_85_OFFROAD_TEXT = `
<h2>Hoverboard Smart 8,5” Off-Road com Bluetooth, LED e Autoequilíbrio</h2>
<p>Mais estabilidade, aderência e diversão para seus passeios. O Hoverboard Smart 8,5” possui rodas robustas com perfil off-road, desenvolvidas para oferecer uma condução mais firme e confortável em pisos regulares e superfícies levemente irregulares.</p>
<p>O sistema de autoequilíbrio inteligente auxilia na adaptação aos movimentos, facilitando o uso por iniciantes e proporcionando maior controle durante curvas, deslocamentos e giros de até 360°.</p>
<p>Com Bluetooth integrado, você pode conectar o celular e ouvir suas músicas favoritas enquanto se diverte. O modelo também conta com iluminação frontal e superior em LED, indicador de bateria e plataforma antiderrapante para apoiar os pés com mais firmeza.</p>
<h3>Principais benefícios</h3>
<ul>
  <li>Sistema de autoequilíbrio inteligente</li>
  <li>Rodas off-road de 8,5 polegadas</li>
  <li>Maior aderência e estabilidade</li>
  <li>Bluetooth integrado para reprodução de músicas</li>
  <li>Iluminação frontal e superior em LED</li>
  <li>Plataforma antiderrapante</li>
  <li>Indicador do nível da bateria</li>
  <li>Movimentos e giros em 360°</li>
  <li>Estrutura reforçada e resistente</li>
  <li>Bolsa para transporte incluída</li>
</ul>
<h3>Especificações técnicas</h3>
<ul>
  <li>Velocidade máxima: até 12 km/h</li>
  <li>Peso suportado: de 20 kg a 100 kg</li>
  <li>Potência: 700 W</li>
  <li>Bateria: lítio 36 V, 4,4 Ah — 158,4 Wh</li>
  <li>Tempo de carregamento: aproximadamente 60 a 120 minutos</li>
  <li>Carregador: bivolt automático, 50–60 Hz</li>
  <li>Peso do produto: aproximadamente 8,8 kg</li>
  <li>Dimensões: 59 × 18 × 16 cm</li>
  <li>Rodas: 8,5 polegadas</li>
  <li>Proteção: IP54 contra poeira e respingos</li>
  <li>Garantia informada: 12 meses</li>
</ul>
<h3>Conteúdo da embalagem</h3>
<ul>
  <li>1 Hoverboard Smart Balance Wheel 8,5”</li>
  <li>1 carregador bivolt</li>
  <li>1 bolsa para transporte</li>
  <li>1 manual do usuário</li>
</ul>
<h3>Orientações importantes</h3>
<p><em>A velocidade e o desempenho podem variar conforme o peso do usuário, carga da bateria, inclinação e condições do terreno. As rodas off-road proporcionam maior aderência, porém o uso em terrenos muito acidentados, com pedras, buracos ou desníveis deve ser evitado.</em></p>
<p><em>O produto possui proteção IP54 contra poeira e respingos, mas não deve ser utilizado sob chuva intensa, em locais alagados ou submerso em água. Para maior proteção durante o uso, recomenda-se utilizar capacete, joelheiras, cotoveleiras e equipamentos adequados.</em></p>
`;

const TRICICLO_TEXT = `
<h2>Triciclo Elétrico Drift 350W com Bluetooth, LED e Assento Ajustável</h2>
<p>Transforme cada passeio em uma experiência cheia de adrenalina. O Triciclo Elétrico Drift 350W combina potência, controle e estilo para realizar curvas, derrapagens e manobras de até 360°.</p>
<p>Equipado com motor de 350W e três níveis de velocidade, permite adaptar o desempenho ao nível de experiência do usuário. Seu assento possui ajuste de comprimento entre 75 e 90 cm, proporcionando uma posição mais confortável durante o uso.</p>
<p>O pneu dianteiro em borracha oferece maior aderência, enquanto as rodas traseiras em PU facilitam os movimentos de drift. Para completar a experiência, o triciclo conta com Bluetooth para reprodução de músicas e iluminação em LED, que deixa o visual ainda mais moderno.</p>
<h3>Principais benefícios</h3>
<ul>
  <li>Motor elétrico com potência de 350W</li>
  <li>Velocidade máxima de até 30 km/h</li>
  <li>Três níveis de velocidade</li>
  <li>Manobras e movimentos de drift em 360°</li>
  <li>Assento ajustável entre 75 e 90 cm</li>
  <li>Bluetooth integrado para reprodução de músicas</li>
  <li>Iluminação em LED</li>
  <li>Pneu dianteiro de borracha</li>
  <li>Rodas traseiras em PU</li>
  <li>Estrutura resistente</li>
  <li>Suporta usuários de até 100 kg</li>
</ul>
<h3>Especificações</h3>
<ul>
  <li>Potência: 350W</li>
  <li>Velocidade máxima: até 30 km/h</li>
  <li>Bateria: lítio 36V</li>
  <li>Capacidade suportada: até 100 kg</li>
  <li>Ajuste do assento: de 75 a 90 cm</li>
  <li>Modos de velocidade: 3 níveis</li>
  <li>Roda dianteira: pneu de borracha</li>
  <li>Rodas traseiras: PU</li>
  <li>Conectividade: Bluetooth</li>
  <li>Iluminação: LED</li>
</ul>
<h3>Diversão com controle e estabilidade</h3>
<p>O guidão proporciona controle direto sobre a direção e a aceleração, enquanto a estrutura baixa ajuda a manter uma posição mais estável durante curvas e manobras. Os diferentes níveis de velocidade permitem começar com mais controle e aumentar o ritmo conforme a experiência.</p>
<h3>Orientações importantes</h3>
<p><em>A velocidade e o desempenho podem variar conforme o peso do usuário, nível da bateria, inclinação e condições do terreno. Utilize somente em áreas planas, secas, privadas e afastadas do trânsito, pedestres e obstáculos.</em></p>
<p><em>É indispensável utilizar capacete, joelheiras, cotoveleiras e demais equipamentos de proteção. Menores de idade devem usar o produto somente com supervisão de um adulto e respeitando as recomendações do fabricante.</em></p>
`;

const BICICLETA_GTS_TEXT = `
<h2>Bicicleta Elétrica GTS Super Power 500W</h2>
<p>Equipada com motor elétrico de 500W, bateria chumbo-ácido de 48V 12Ah e velocidade máxima de até 32 km/h, ela foi desenvolvida para trajetos urbanos cotidianos, oferecendo condução simples e recursos que tornam o deslocamento mais confortável.</p>
<p>Seu design compacto, banco duplo, cesto frontal, sistema de iluminação e acelerador independente tornam a GTS Super Power uma alternativa funcional para diferentes rotinas.</p>

<h3>Desempenho e potência</h3>
<ul>
  <li><strong>Motor elétrico de 500W:</strong> oferece desempenho adequado para trajetos urbanos, proporcionando uma condução prática para deslocamentos do dia a dia.</li>
  <li><strong>Velocidade máxima de até 32 km/h:</strong> permite deslocamentos ágeis em percursos urbanos, respeitando sempre as condições da via e as regras locais de circulação.</li>
  <li><strong>Bateria 48V 12Ah:</strong> utiliza bateria chumbo-ácido de 48V e 12Ah, responsável pelo fornecimento de energia ao conjunto elétrico.</li>
  <li><strong>Acelerador independente:</strong> permite movimentar a bicicleta sem a necessidade de pedalar continuamente, oferecendo mais praticidade durante o uso.</li>
</ul>

<h3>Conforto e praticidade</h3>
<p>A GTS Super Power foi projetada para oferecer conforto durante os deslocamentos urbanos.</p>
<ul>
  <li>Banco acolchoado</li>
  <li>Assento traseiro para passageiro</li>
  <li>Encosto traseiro</li>
  <li>Pedaleiras para passageiro</li>
  <li>Plataforma ampla para apoio dos pés</li>
  <li>Cesto frontal</li>
  <li>Suspensão traseira</li>
  <li>Estrutura compacta para uso urbano</li>
</ul>

<h3>Cesto frontal incluso</h3>
<p>O cesto frontal permite transportar pequenos objetos, bolsas, compras e itens pessoais durante os deslocamentos.</p>
<p>Além de funcional, ele complementa o visual urbano e prático do modelo.</p>

<h3>Tecnologia para o dia a dia</h3>
<ul>
  <li><strong>Display digital:</strong> permite acompanhar informações importantes durante o uso, como velocidade e nível da bateria.</li>
  <li><strong>Sistema de iluminação:</strong> conta com iluminação dianteira, traseira e lateral, proporcionando maior visibilidade durante os deslocamentos.</li>
  <li><strong>Acelerador independente:</strong> oferece mais facilidade para iniciar o movimento e conduzir o veículo sem necessidade de pedalar continuamente.</li>
</ul>

<h3>Segurança e estabilidade</h3>
<ul>
  <li><strong>Freios a tambor:</strong> sistema de frenagem a tambor nas rodas dianteira e traseira.</li>
  <li><strong>Rodas aro 14”:</strong> contribuem para uma condução estável em percursos urbanos.</li>
  <li><strong>Capacidade de até 120 kg:</strong> peso máximo suportado informado pelo fabricante.</li>
</ul>

<h3>Dimensões e perfil de uso</h3>
<p>A estrutura da GTS Super Power foi projetada para oferecer posição confortável durante o uso urbano.</p>
<p>Altura recomendada do usuário: mínima de aproximadamente 166 cm e máxima de aproximadamente 175 cm. Essas medidas são referências informadas na ficha técnica e podem variar conforme preferência e postura do usuário.</p>

<h3>Economia no dia a dia</h3>
<p>Por utilizar propulsão elétrica, a GTS Super Power representa uma alternativa econômica para deslocamentos urbanos.</p>
<ul>
  <li>Não utiliza combustível</li>
  <li>Recarga elétrica</li>
  <li>Baixo custo operacional</li>
  <li>Manutenção relativamente simples</li>
  <li>Ideal para pequenos e médios deslocamentos</li>
</ul>

<h3>Especificações técnicas</h3>
<ul>
  <li>Marca: GTS</li>
  <li>Modelo: Super Power 500W</li>
  <li>Tipo: bicicleta elétrica / scooter elétrica urbana</li>
  <li>Motor: 500W</li>
  <li>Velocidade máxima: até 32 km/h</li>
  <li>Bateria: chumbo-ácido</li>
  <li>Tensão: 48V</li>
  <li>Capacidade da bateria: 12Ah</li>
  <li>Bateria removível: não</li>
  <li>Acelerador independente: sim</li>
  <li>Peso máximo suportado: 120 kg</li>
  <li>Peso aproximado do equipamento: entre 34 e 37 kg, conforme configuração</li>
  <li>Rodas: aro 14”</li>
  <li>Altura mínima recomendada: 166 cm</li>
  <li>Altura máxima recomendada: 175 cm</li>
  <li>Dobrável: não</li>
  <li>Sistema de iluminação: sim</li>
  <li>Display digital: sim</li>
  <li>Freio dianteiro: tambor</li>
  <li>Freio traseiro: tambor</li>
  <li>Cesto frontal: sim</li>
  <li>Banco duplo: sim</li>
  <li>Requer montagem: sim</li>
</ul>

<h3>Primeira carga e recarga</h3>
<p>Para melhor desempenho da bateria:</p>
<ul>
  <li>Primeira carga recomendada: entre 8 e 10 horas</li>
  <li>Utilize sempre o carregador adequado</li>
  <li>Evite deixar a bateria completamente descarregada por longos períodos</li>
  <li>Faça recargas regulares para preservar a vida útil da bateria</li>
</ul>

<h3>Itens inclusos</h3>
<ul>
  <li>1 Bicicleta Elétrica GTS Super Power 500W</li>
  <li>1 bateria 48V 12Ah</li>
  <li>1 carregador</li>
  <li>1 cesto frontal</li>
  <li>1 display digital</li>
  <li>Sistema de iluminação</li>
</ul>

<h3>Montagem e manutenção</h3>
<p>O produto requer montagem e ajustes antes do uso.</p>
<p>Recomendamos que a montagem seja realizada por profissional qualificado, utilizando ferramentas adequadas para garantir o correto funcionamento e a segurança do equipamento.</p>
<p>Também é importante realizar verificações periódicas de:</p>
<ul>
  <li>Calibragem dos pneus</li>
  <li>Sistema de freios</li>
  <li>Aperto de parafusos</li>
  <li>Conectores elétricos</li>
  <li>Corrente</li>
  <li>Sistema de iluminação</li>
</ul>

<h3>Recomendações de uso</h3>
<ul>
  <li>Não exceda o limite de 120 kg</li>
  <li>Evite alagamentos e contato excessivo com água</li>
  <li>Não utilize em terrenos inadequados</li>
  <li>Mantenha os pneus calibrados</li>
  <li>Faça revisões periódicas</li>
  <li>Utilize sempre equipamentos de segurança adequados</li>
</ul>

<h3>Mobilidade urbana</h3>
<p>A GTS Super Power possui características voltadas para mobilidade urbana e deslocamentos cotidianos.</p>
<p>O enquadramento para circulação em vias públicas deve considerar as características técnicas reais do produto, as regras da Resolução CONTRAN nº 996/2023 e eventuais regulamentações municipais ou estaduais aplicáveis.</p>
<p>Recomendamos verificar as regras locais antes da utilização em vias públicas.</p>

<h3>Para quem é indicada?</h3>
<ul>
  <li>Deslocamentos urbanos</li>
  <li>Trajetos curtos e médios</li>
  <li>Uso cotidiano</li>
  <li>Compras e pequenas tarefas</li>
  <li>Quem busca transporte elétrico econômico</li>
  <li>Quem valoriza cesto frontal e espaço para passageiro</li>
  <li>Quem procura uma solução compacta para mobilidade</li>
</ul>

<h3>Praticidade para todos os dias</h3>
<p>A Bicicleta Elétrica GTS Super Power 500W combina motor elétrico, design compacto, banco confortável, cesto frontal e acelerador independente em um modelo desenvolvido para tornar a rotina mais simples.</p>
<p>Uma alternativa prática para quem deseja mobilidade elétrica com economia, conforto e facilidade de uso.</p>
`;

const BICICLETA_X13_TEXT = `
<h2>Bicicleta Elétrica X13 1000W</h2>
<p>Com motor elétrico de 1000W, bateria de lítio removível de 60V 20Ah, velocidade de até 32 km/h e autonomia de até 45 km por carga, a X13 reúne desempenho, tecnologia e conforto em um modelo moderno e completo para mobilidade urbana.</p>
<p>Além do excelente conjunto elétrico, possui banco duplo com encosto, suspensão dianteira e traseira, iluminação Full LED, painel digital, Bluetooth, entrada USB, suporte para celular e até marcha ré para facilitar manobras.</p>

<h3>Pré-montada e revisada</h3>
<p>A X13 é enviada pré-montada e revisada dentro da caixa, oferecendo mais praticidade e segurança ao receber o produto. Isso reduz a necessidade de montagens complexas após a entrega e facilita a preparação para o primeiro uso.</p>

<h3>Desempenho e potência</h3>
<ul>
  <li><strong>Motor elétrico de 1000W:</strong> potência ideal para deslocamentos urbanos, oferecendo boa resposta em acelerações e trajetos do dia a dia.</li>
  <li><strong>Velocidade de até 32 km/h:</strong> deslocamento ágil e confortável para uso urbano.</li>
  <li><strong>Autonomia de até 45 km:</strong> excelente rendimento para trajetos cotidianos. A autonomia pode variar conforme peso transportado, terreno, velocidade, temperatura, condições da bateria e modo de condução.</li>
  <li><strong>Bateria de lítio 60V 20Ah removível:</strong> facilita a recarga e oferece maior praticidade no dia a dia.</li>
  <li><strong>Espaço para duas baterias:</strong> o compartimento comporta até duas unidades. O produto acompanha uma bateria; a segunda pode ser adquirida e instalada separadamente.</li>
  <li><strong>Recarga em até 6 horas:</strong> pode ser carregada em uma tomada comum.</li>
</ul>

<h3>Conforto para o dia a dia</h3>
<p>A X13 foi projetada para proporcionar uma experiência mais confortável durante os deslocamentos, inclusive em trajetos urbanos com pequenas irregularidades no piso.</p>
<ul>
  <li>Banco duplo acolchoado</li>
  <li>Encosto para passageiro</li>
  <li>Suspensão dianteira e traseira</li>
  <li>Plataforma ampla para os pés</li>
  <li>Pedaleiras retráteis para passageiro</li>
  <li>Capacidade de carga de até 150 kg</li>
</ul>

<h3>Tecnologia a bordo</h3>
<ul>
  <li><strong>Painel digital:</strong> exibe velocidade, nível da bateria e modo de condução.</li>
  <li><strong>Três modos de velocidade:</strong> escolha o nível de desempenho mais adequado para cada situação.</li>
  <li><strong>Marcha ré:</strong> mais praticidade para estacionar e realizar manobras em espaços reduzidos.</li>
  <li><strong>Bluetooth integrado:</strong> conecte o celular e utilize o sistema de áudio da bicicleta.</li>
  <li><strong>Suporte para celular com USB:</strong> mantenha o smartphone posicionado e utilize a conexão USB para carregamento.</li>
  <li><strong>Chave eletrônica:</strong> sistema moderno de acionamento e destravamento.</li>
  <li><strong>Alarme antifurto:</strong> acompanha controle remoto para maior segurança.</li>
</ul>

<h3>Iluminação Full LED</h3>
<p>A X13 possui sistema de iluminação completo para maior visibilidade, com farol dianteiro LED, lanterna traseira, setas e iluminação auxiliar.</p>

<h3>Segurança e estabilidade</h3>
<ul>
  <li><strong>Freio dianteiro a disco hidráulico:</strong> maior eficiência e controle durante as frenagens.</li>
  <li><strong>Pneus aro 10”:</strong> pneus sem câmara montados em rodas de liga leve, desenvolvidos para estabilidade e conforto no uso urbano.</li>
  <li><strong>Suspensão dianteira e traseira:</strong> ajuda a absorver impactos e proporciona uma condução mais confortável.</li>
</ul>

<h3>Economia elétrica</h3>
<p>Por utilizar motor elétrico, a X13 oferece uma alternativa econômica para deslocamentos cotidianos:</p>
<ul>
  <li>Não utiliza combustível</li>
  <li>Não possui motor a combustão</li>
  <li>Baixo custo operacional</li>
  <li>Recarga em tomada comum</li>
  <li>Menor necessidade de manutenção quando comparada a veículos convencionais</li>
</ul>

<h3>Especificações técnicas</h3>
<ul>
  <li>Modelo: X13</li>
  <li>Tipo: bicicleta elétrica</li>
  <li>Motor: 1000W</li>
  <li>Velocidade máxima: até 32 km/h</li>
  <li>Autonomia: até 45 km por carga*</li>
  <li>Bateria: lítio 60V 20Ah removível</li>
  <li>Capacidade para baterias: até 2 unidades</li>
  <li>Quantidade de baterias incluídas: 1</li>
  <li>Tempo de carregamento: até 6 horas</li>
  <li>Primeira carga recomendada: aproximadamente 12 horas</li>
  <li>Vida útil informada da bateria: até 1000 ciclos</li>
  <li>Modos de velocidade: 3</li>
  <li>Marcha ré: sim</li>
  <li>Peso máximo suportado: até 150 kg</li>
  <li>Freio dianteiro: disco hidráulico</li>
  <li>Suspensão dianteira e traseira: sim</li>
  <li>Pneus: aro 10”, sem câmara</li>
  <li>Rodas: liga leve</li>
  <li>Painel digital, Bluetooth, entrada USB e suporte para celular: sim</li>
  <li>Iluminação Full LED: sim</li>
  <li>Alarme antifurto, controle remoto e chave eletrônica: sim</li>
  <li>Pedaleira para passageiro: sim</li>
</ul>
<p><em>*A autonomia real pode variar conforme peso transportado, inclinação do terreno, velocidade, temperatura, nível de carga, condições da bateria, pressão dos pneus e forma de condução.</em></p>

<h3>Itens inclusos</h3>
<ul>
  <li>1 Bicicleta Elétrica X13 1000W</li>
  <li>1 bateria de lítio 60V 20Ah</li>
  <li>1 carregador bivolt 60V</li>
  <li>1 kit de alarme</li>
  <li>Controles remotos</li>
</ul>
<p><strong>Importante:</strong> embora o compartimento tenha capacidade para duas baterias, a bicicleta é enviada com apenas uma bateria. A segunda bateria é opcional e adquirida separadamente.</p>

<h3>Uso e conservação</h3>
<ul>
  <li>Evite descarregar completamente a bateria com frequência</li>
  <li>Utilize o carregador adequado</li>
  <li>Verifique periodicamente pneus e sistema de frenagem</li>
  <li>Mantenha parafusos e componentes devidamente ajustados</li>
  <li>Evite alagamentos e contato excessivo com água</li>
  <li>Não ultrapasse o limite máximo de carga</li>
</ul>
<p>A bicicleta possui resistência para situações leves de umidade, porém não deve ser submersa ou utilizada em condições de alagamento.</p>

<h3>Mobilidade urbana</h3>
<p>A X13 possui características compatíveis com equipamentos elétricos destinados à mobilidade urbana. O enquadramento para circulação em vias públicas deve observar as características técnicas efetivas do produto, as regras da Resolução CONTRAN nº 996/2023 e eventuais regulamentações locais.</p>
<p>Recomendamos que o comprador consulte as regras de circulação aplicáveis em sua cidade antes da utilização em vias públicas.</p>

<h3>Garantia</h3>
<p>Garantia de fábrica: 6 meses.</p>
<p>A garantia não cobre danos decorrentes de mau uso, quedas ou colisões, alterações não autorizadas, sobrecarga, uso inadequado ou manutenção realizada de forma incorreta.</p>
<p>Serviços de manutenção e revisão próprios estão disponíveis somente na cidade de São Paulo. Para outras regiões, recomendamos procurar assistência ou oficina especializada em veículos elétricos.</p>

<h3>Por que escolher a X13?</h3>
<p>A Bicicleta Elétrica X13 1000W reúne motor potente, bateria removível, autonomia de até 45 km, espaço para uma segunda bateria, banco duplo, suspensão dianteira e traseira, marcha ré, painel digital, Bluetooth, USB, suporte para celular, iluminação Full LED e alarme antifurto.</p>
<p>Uma opção completa para quem procura mobilidade elétrica com tecnologia, economia e praticidade.</p>
`;


const HTML_CLASSES =
  "bk-product-description text-sm leading-relaxed text-muted-foreground [&_img]:mx-auto [&_img]:my-3 [&_img]:h-auto [&_img]:rounded-lg [&_img]:select-none [&_a]:text-primary [&_a]:underline [&_h1]:font-display [&_h2]:font-display [&_h3]:font-display [&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:text-foreground [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_h1]:mt-4 [&_h2]:mt-4 [&_h3]:mt-3 [&_h1]:mb-2 [&_h2]:mb-2 [&_h3]:mb-2 [&_h1]:text-xl [&_h2]:text-lg [&_h3]:text-base [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_iframe]:my-3 [&_iframe]:w-full [&_iframe]:aspect-video [&>*:last-child]:mb-0";

interface CollapsibleProps {
  html: string;
  collapsedHeight: number;
  label?: string;
  alwaysShowToggle?: boolean;
  defaultExpanded?: boolean;
}

function Collapsible({ html, collapsedHeight, label = "Ver descrição completa", alwaysShowToggle = false, defaultExpanded = false }: CollapsibleProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [fullyOpen, setFullyOpen] = useState(defaultExpanded);
  const [needsToggle, setNeedsToggle] = useState(alwaysShowToggle);
  const [contentHeight, setContentHeight] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const measure = () => {
      if (!ref.current) return;
      const h = ref.current.scrollHeight;
      setContentHeight(h);
      setNeedsToggle(alwaysShowToggle || h > collapsedHeight + 20);
    };
    measure();
    const timer = setTimeout(measure, 300);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(ref.current);
    }
    const images = ref.current.querySelectorAll("img");
    const onLoad = () => measure();
    images.forEach((img) => {
      if (!img.complete) img.addEventListener("load", onLoad);
    });
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(timer);
      observer?.disconnect();
      images.forEach((img) => img.removeEventListener("load", onLoad));
      window.removeEventListener("resize", measure);
    };
  }, [html, collapsedHeight, alwaysShowToggle]);

  useEffect(() => {
    return () => {
      if (openTimer.current) clearTimeout(openTimer.current);
    };
  }, []);

  const toggle = () => {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (expanded) {
      // Volta primeiro para altura em px para o fechamento animar suavemente.
      setFullyOpen(false);
      requestAnimationFrame(() => requestAnimationFrame(() => setExpanded(false)));
    } else {
      setExpanded(true);
      // Após a animação de abertura, remove o limite de altura por completo,
      // garantindo que nenhuma imagem fique cortada mesmo se carregar depois.
      openTimer.current = setTimeout(() => setFullyOpen(true), 500);
    }
  };

  return (
    <div>
      <div
        className="relative overflow-hidden transition-[max-height] duration-500 ease-in-out"
        style={{
          maxHeight: fullyOpen ? "none" : expanded ? contentHeight ?? "none" : collapsedHeight,
        }}
      >
        <div
          ref={ref}
          className={HTML_CLASSES}
          onContextMenu={(e) => {
            if ((e.target as HTMLElement).tagName === "IMG") e.preventDefault();
          }}
          onDragStart={(e) => {
            if ((e.target as HTMLElement).tagName === "IMG") e.preventDefault();
          }}
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
        />
        {!expanded && needsToggle && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/80 to-transparent" />
        )}
      </div>
      {needsToggle && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={toggle}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-5 py-2 text-xs font-bold uppercase tracking-wider text-foreground transition hover:border-primary hover:text-primary"
          >
            {expanded ? "Ver menos" : label}
            <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </button>
        </div>
      )}
    </div>
  );
}


interface Props {
  title: string;
  descriptionHtml: string;
}

export function ProductDescription({ title, descriptionHtml }: Props) {
  const isTriciclo = /triciclo/i.test(title);
  const isBicicletaX13 = /x13/i.test(title);
  const isBicicletaGts = /bicicleta.*(gts|super\s*power)|(gts|super\s*power).*bicicleta/i.test(title);
  const is85 = /8[.,]?5/i.test(title) && /off[-\s]?road/i.test(title);
  const is65 = /6[.,]?5/i.test(title) && !/8[.,]?5/i.test(title);
  const is10 = /10\s*(polegadas|")/i.test(title);
  const customHtml = isBicicletaX13 ? BICICLETA_X13_TEXT : isBicicletaGts ? BICICLETA_GTS_TEXT : isTriciclo ? TRICICLO_TEXT : is85 ? HOVERBOARD_85_OFFROAD_TEXT : is65 ? HOVERBOARD_65_TEXT : is10 ? HOVERBOARD_10_TEXT : null;
  const hasShopifyHtml = !!descriptionHtml && descriptionHtml.trim().length > 0;

  if (!customHtml && !hasShopifyHtml) return null;

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-8">
      {customHtml && (
        <Collapsible html={customHtml} collapsedHeight={260} label="Ver descrição completa" />
      )}
      {hasShopifyHtml && (
        <Collapsible html={descriptionHtml} collapsedHeight={520} label="Ver imagens e detalhes" alwaysShowToggle />
      )}

    </div>
  );
}

