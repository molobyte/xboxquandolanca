/**
 * Dados editoriais traduzidos do Recap do The Game Awards 2026
 * Extraídos de trailers.txt (57 anúncios na ordem da apresentação) e winners.txt (30 categorias).
 */

export const RECAP_META = {
  eyebrow: 'Especial · The Game Awards 2026',
  title: 'The Game Awards 2026: Todos os anúncios, trailers e a lista completa de vencedores',
  publishedAt: '2026-12-11',
  publishedLabel: '11 de dezembro de 2026',
  lead:
    'O The Game Awards chegou ao fim de mais uma edição histórica com quase 60 anúncios no palco. Em uma noite dominada por Grand Theft Auto VI — eleito Jogo do Ano com oito troféus no total —, a cerimônia também trouxe grandes revelações como BioShock: Memento Mori, o remake do BioShock original, um novo trailer de The Witcher 4 com Lady Gaga e a confirmação do remake de The Simpsons: Hit & Run.',
  trailersIntro:
    'Confira abaixo a cobertura completa de tudo o que foi anunciado no The Game Awards 2026, na ordem exata da apresentação, com todos os trailers e vídeos oficiais.',
  trailersClosing:
    'Grand Theft Auto VI encerrou a noite conquistando o prêmio máximo de Jogo do Ano e saindo do palco com oito troféus no total.',
  winnersSummary: [
    'Grand Theft Auto VI venceu como Jogo do Ano no The Game Awards 2026. Os grandes destaques da noite foram a Rockstar Games — com GTA VI faturando 8 prêmios no total — e a House House, com Big Walk levando três troféus.',
    'The Legend of Zelda (Nintendo) saiu com um prêmio, enquanto Pokémon Pokopia teve 100% de aproveitamento ao vencer nas duas categorias em que foi indicado.',
  ],
  highlights: [
    {
      label: 'Jogo do Ano (GOTY)',
      value: 'Grand Theft Auto VI',
      detail: '8 prêmios no total · Rockstar Games',
      accent: 'gold',
    },
    {
      label: 'Destaque Independente',
      value: 'Big Walk',
      detail: '3 prêmios · House House / Panic',
      accent: 'green',
    },
    {
      label: '100% de Aproveitamento',
      value: 'Pokémon Pokopia',
      detail: '2 prêmios em 2 indicações',
      accent: 'neutral',
    },
    {
      label: 'Anúncios no Palco',
      value: '57 revelações',
      detail: '54 trailers + 3 prévias oficiais',
      accent: 'neutral',
    },
  ],
  topWinners: [
    { title: 'Grand Theft Auto VI', count: 8, note: 'Inclui Jogo do Ano (GOTY)' },
    { title: 'Big Walk', count: 3, note: 'Impacto, Indie e Multiplayer' },
    { title: 'Pokémon Pokopia', count: 2, note: 'Família e Simulação/Estratégia' },
  ],
};

export const ANNOUNCEMENT_CATEGORIES = [
  { id: 'all', label: 'Todos' },
  { id: 'highlight', label: 'Destaques' },
  { id: 'game', label: 'Jogos' },
  { id: 'dlc', label: 'DLCs & Eventos' },
  { id: 'media', label: 'Séries & Filmes' },
];

export const TGA_ANNOUNCEMENTS = [
  {
    order: 1,
    title: 'BioShock: Memento Mori',
    description:
      'BioShock: Memento Mori, o quarto jogo da franquia BioShock, foi finalmente anunciado oficialmente. Mais detalhes serão confirmados futuramente.',
    releaseLabel: 'Data a confirmar',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'MY6Kkd5XR3Q',
      title: 'BioShock Memento Mori - Official Reveal Teaser',
    },
  },
  {
    order: 2,
    title: 'BioShock (Remake)',
    description:
      'O BioShock original vai ganhar um remake completo. O projeto está em desenvolvimento pela Certain Affinity e tem lançamento previsto para 2028.',
    releaseLabel: '2028',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'pu-ofqVOFwU',
      title: 'BioShock - Official Announce Trailer',
    },
  },
  {
    order: 3,
    title: 'The Witcher 4',
    description:
      'The Witcher 4 chega em 2028. O novo trailer inédito confirmou a presença de Geralt e revelou que Lady Gaga vai interpretar uma vilã no jogo.',
    releaseLabel: '2028',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'ep9S983_0yk',
      title: 'The Witcher IV World Premiere Trailer with Lady Gaga from The Game Awards 2026',
    },
  },
  {
    order: 4,
    title: 'Dead Rising: Wreckoning',
    description:
      'Dead Rising: Wreckoning chega em 2028. A Capcom situará a nova aventura em um “estúdio de cinema saído do inferno”.',
    releaseLabel: '2028',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: '_1V5KWylgHY',
      title: 'Dead Rising: Wreckoning World Premiere Trailer from The Game Awards 2026',
    },
  },
  {
    order: 5,
    title: 'Witchfire (Versão 1.0)',
    description:
      'Witchfire é um shooter com elementos de RPG em desenvolvimento há quase uma década. A “experiência completa” (versão 1.0) chega em 16 de fevereiro de 2027.',
    releaseLabel: '16 fev 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'TPX_zvZ497s',
      title: 'Witchfire - 1.0 Release Date Trailer',
    },
  },
  {
    order: 6,
    title: 'Turok: Origins',
    description:
      'Um novo trailer de Turok: Origins foi exibido no evento. O jogo chega na primavera norte-americana de 2027 (entre março e junho) e incluirá fases clássicas em homenagem à franquia Turok.',
    releaseLabel: '2º tri 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: '-_OxAXmyyGk',
      title: 'Turok: Origins | The Game Awards 2026 Trailer',
    },
  },
  {
    order: 7,
    title: 'Final Fantasy VII Revelation',
    description:
      'A Square Enix apresentou um novo trailer de gameplay de Final Fantasy VII Revelation, destacando ainda mais o mundo aberto do jogo.',
    releaseLabel: 'Em breve',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'qWS8wAAXM1w',
      title: 'FINAL FANTASY VII REVELATION | Battle for the Planet Trailer',
    },
  },
  {
    order: 8,
    title: 'Kingdom Hearts IV',
    description:
      'Kingdom Hearts IV ganhou um novo trailer no palco, revelando uma área inspirada na Mansão Mal-Assombrada (Haunted Mansion).',
    releaseLabel: 'Em breve',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'FBlKkt0Vj3Y',
      title: 'KINGDOM HEARTS IV - TGA 2026 Trailer',
    },
  },
  {
    order: 9,
    title: 'Project Sanguis (Unbound / Shift Up)',
    description:
      'Project Sanguis é o novo jogo da Unbound, estúdio de Shinji Mikami. A equipe também está trabalhando em outros dois projetos — Codename Rain e Lufona: Lior’s Nocturne —, todos publicados pela Shift Up.',
    releaseLabel: 'Revelação mundial',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: '1QWTtN3F8eI',
      title: 'Project Sanguis World Premiere Trailer from The Game Awards 2026',
    },
  },
  {
    order: 10,
    title: 'Fallout — 3ª Temporada',
    description:
      'A terceira temporada da série Fallout estreia no verão norte-americano de 2027 (meados de 2027), e o evento exibiu o primeiro teaser oficial.',
    releaseLabel: 'Meados de 2027',
    category: 'media',
    badge: 'Série · Prime Video',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'qw-dMjc7qKw',
      title: 'Fallout Season Three - Sneak Peek | Prime Video',
    },
  },
  {
    order: 11,
    title: 'Wuthering Waves',
    description:
      'Um novo trailer promocional de Wuthering Waves foi apresentado durante a cerimônia.',
    releaseLabel: 'Atualização',
    category: 'dlc',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'OCOe3EyU2xU',
      title: 'Wuthering Waves TGA 2026 Promotion Video | Strider Mechsuit Fully Charged',
    },
  },
  {
    order: 12,
    title: 'Marathon: Symbiosis',
    description:
      'Symbiosis, de Marathon, está com uma Semana de Acesso Aberto (Open Play Week) disponível gratuitamente até 15 de dezembro de 2026.',
    releaseLabel: 'Até 15 dez 2026',
    category: 'dlc',
    badge: 'Acesso aberto',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'Jnoj3ePnL4s',
      title: 'Symbiosis Cinematic Trailer | Marathon',
    },
  },
  {
    order: 13,
    title: 'Metro 2039',
    description:
      'Metro 2039 recebeu um novo trailer em 4K e teve sua data oficial de lançamento confirmada para 4 de fevereiro de 2027.',
    releaseLabel: '4 fev 2027',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'J4MvUH68_3I',
      title: 'METRO 2039 | The Game Awards Trailer (4K)',
    },
  },
  {
    order: 14,
    title: '007 First Light — Crown of Aleph',
    description:
      '007 First Light receberá novas missões de história em fevereiro de 2027. Uma delas, intitulada Crown of Aleph, terá participação especial de Doja Cat.',
    releaseLabel: 'Fev 2027',
    category: 'dlc',
    badge: 'DLC de história',
    highlight: false,
    media: {
      type: 'youtube',
      id: '2rLaNnUTsIo',
      title: '007 First Light – Crown of Aleph Reveal Trailer (Ft. Doja Cat)',
    },
  },
  {
    order: 15,
    title: 'The Duskbloods',
    description:
      'Exclusivo de Nintendo Switch 2, The Duskbloods ganhou um novo trailer e confirmou lançamento para 18 de março de 2027.',
    releaseLabel: '18 mar 2027',
    category: 'game',
    badge: 'Exclusivo Switch 2',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'Cvl9X8VTEBI',
      title: 'The Duskbloods World Premiere Trailer from The Game Awards 2026',
    },
  },
  {
    order: 16,
    title: 'Atomic Heart: The Cube',
    description:
      'Um novo trailer de gameplay foi revelado para Atomic Heart: The Cube, um shooter RPG multiplayer ambientado no universo da franquia.',
    releaseLabel: 'Em breve',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'znZ236dftyk',
      title: 'Atomic Heart: The CUBE - Gameplay Reveal Trailer | TGA26',
    },
  },
  {
    order: 17,
    title: 'The Lord of the Rings: Legolas',
    description:
      'Um teaser bem curto anunciou The Lord of the Rings: Legolas, novo jogo da Terra-média focado no elfo e desenvolvido pela Crystal Dynamics.',
    releaseLabel: 'Teaser oficial',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'ZN1YXywbm4U',
      title: 'The Lord of the Rings: Legolas World Premiere Trailer from The Game Awards 2026',
    },
  },
  {
    order: 18,
    title: 'Exodus',
    description:
      'O jogo de ação sci-fi Exodus, da Wizards of the Coast, recebeu um novo trailer — e uma demonstração jogável já está disponível agora.',
    releaseLabel: 'Demo já disponível',
    category: 'game',
    badge: 'Demo liberada',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'KIju_Wj6PdM',
      title: 'EXODUS Who Lives Forever Trailer | The Game Awards 2026',
    },
  },
  {
    order: 19,
    title: 'Valorant: Operation Nightfall',
    description:
      'Um trailer revelou o filme animado de Valorant intitulado Operation Nightfall, com estreia marcada para janeiro de 2027.',
    releaseLabel: 'Jan 2027',
    category: 'media',
    badge: 'Filme animado',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'ndjQ7H1lAgI',
      title: 'OPERATION NIGHTFALL // Official Trailer - VALORANT',
    },
  },
  {
    order: 20,
    title: 'Clutch',
    description:
      'O jogo de corrida Clutch, desenvolvido pela Maverick Games, recebeu um novo trailer confirmando o lançamento para 8 de março de 2027.',
    releaseLabel: '8 mar 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'fcMAPVVcPBg',
      title: 'CLUTCH - Release Date Trailer',
    },
  },
  {
    order: 21,
    title: 'Vindictus: Defying Fate',
    description:
      'Um novo trailer de história foi mostrado para Vindictus: Defying Fate. Um período de testes beta acontecerá entre 6 e 13 de janeiro de 2027.',
    releaseLabel: 'Beta 6–13 jan 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'Ytp3JADKo5c',
      title: 'Vindictus: Defying Fate - "The Sin I Must Atone For" Karok Character Story',
    },
  },
  {
    order: 22,
    title: 'God of War Laufey',
    description:
      'Um novo trailer focado na história foi exibido para God of War Laufey. Conforme anunciado anteriormente após o adiamento, o título será lançado em 20 de maio de 2027.',
    releaseLabel: '20 mai 2027',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'wtjGNj3tBtg',
      title: 'God of War Laufey - Story Trailer | PS5 Games',
    },
  },
  {
    order: 23,
    title: 'Hitman: World of Assassination — The Standoff',
    description:
      'A próxima missão por tempo limitado de Alvo Elusivo (Elusive Target) em Hitman será The Standoff, estrelada pelo ator Giancarlo Esposito.',
    releaseLabel: 'Evento limitado',
    category: 'dlc',
    badge: 'Alvo Elusivo',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'lvfrgAhxxfE',
      title: 'HITMAN World of Assassination - Giancarlo Esposito is the next Elusive Target',
    },
  },
  {
    order: 24,
    title: 'Resident Evil Requiem: Echoes of Spencer',
    description:
      'Echoes of Spencer foi anunciado como a expansão de história (DLC) de Resident Evil Requiem, com lançamento previsto para março de 2027.',
    releaseLabel: 'Mar 2027',
    category: 'dlc',
    badge: 'DLC de história',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'St1nczQiuAE',
      title: 'Resident Evil Requiem DLC Echoes of Spencer World Premiere Trailer from The Game Awards 2026',
    },
  },
  {
    order: 25,
    title: 'Resident Evil Fragments',
    description:
      'Resident Evil Fragments é uma série animada de nove episódios que cobrirá histórias desde Resident Evil 0 até Requiem. A estreia está prevista para 2027.',
    releaseLabel: '2027',
    category: 'media',
    badge: 'Série animada · 9 eps',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'qSJwPwjQWUs',
      title: 'Resident Evil Fragments Animated Series World Premiere Trailer from The Game Awards 2026',
    },
  },
  {
    order: 26,
    title: 'The Simpsons: Hit & Run (Remake)',
    description:
      'O aguardado remake de The Simpsons: Hit & Run foi oficialmente confirmado com um trailer bem-humorado fazendo paródia do próprio The Game Awards.',
    releaseLabel: 'Anunciado',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: '-lu931xSg0o',
      title: 'The Simpsons: Hit & Run | Announce Trailer',
    },
  },
  {
    order: 27,
    title: 'Tomb Raider: Legacy of Atlantis',
    description:
      'Um novo trailer de história de Tomb Raider: Legacy of Atlantis foi revelado, confirmando que o jogo terá trechos inéditos ambientados no presente enquanto o remake principal se desenrola por meio de flashbacks.',
    releaseLabel: 'Em breve',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'KglbzrTRUMU',
      title: 'Tomb Raider Legacy of Atlantis Story Trailer',
    },
  },
  {
    order: 28,
    title: 'Lords of the Fallen II',
    description:
      'Um novo trailer de gameplay de Lords of the Fallen II confirmou a data de lançamento do jogo para 29 de abril de 2027, com pré-venda já aberta.',
    releaseLabel: '29 abr 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: '2R-XrOcKq6E',
      title: 'Lords of the Fallen II: Release Date Gameplay Trailer - Pre-order Now',
    },
  },
  {
    order: 29,
    title: 'Arknights: Endfield (Versão 2.0)',
    description:
      'Um trailer promocional de Arknights: Endfield apresentou os novos conteúdos que chegam com a atualização da Versão 2.0.',
    releaseLabel: 'Versão 2.0',
    category: 'dlc',
    highlight: false,
    media: {
      type: 'youtube',
      id: '7xexUq5np-8',
      title: 'Arknights: Endfield TGA 2026 Promo Trailer',
    },
  },
  {
    order: 30,
    title: 'It Takes Another Two',
    description:
      'A Hazelight revelou um teaser do seu próximo projeto: It Takes Another Two, sequência direta de It Takes Two. O lançamento está marcado para 2028.',
    releaseLabel: '2028',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'c5oHb1s-aiQ',
      title: 'It Takes Another Two | Official Teaser Trailer',
    },
  },
  {
    order: 31,
    title: 'Lost Order',
    description:
      'Lost Order, novo RPG de ação desenvolvido pela Cygames, foi anunciado com janela de lançamento para 2027.',
    releaseLabel: '2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'Qguqgh8XLTw',
      title: 'Lost Order – Announcement Trailer',
    },
  },
  {
    order: 32,
    title: 'Back 4 Blood 2',
    description:
      'Back 4 Blood 2 foi confirmado com lançamento marcado para 27 de maio de 2027 em um novo trailer de anúncio.',
    releaseLabel: '27 mai 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'y1LmAyZke7s',
      title: 'Back 4 Blood 2 - Announcement Trailer',
    },
  },
  {
    order: 33,
    title: 'Warrants: A Ready or Not Story',
    description:
      'Warrants: A Ready or Not Story é um FPS single-player derivado do universo Ready or Not, previsto para chegar em 2027.',
    releaseLabel: '2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'MFI8Fm6PE58',
      title: 'Warrants: A Ready or Not Story - Official Reveal Trailer',
    },
  },
  {
    order: 34,
    title: 'Silver Palace',
    description:
      'Silver Palace lança em 14 de dezembro de 2026 e ganhou um trailer especial na reta final antes da estreia.',
    releaseLabel: '14 dez 2026',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'ccTIbxJbzlE',
      title: 'Silver Palace | TGA 2026 Special Trailer - Through the Flames',
    },
  },
  {
    order: 35,
    title: 'Sword & Fairy: The Twin Blade',
    description:
      'Sword & Fairy: The Twin Blade é um RPG por turnos com lançamento marcado para 28 de maio de 2027, apresentado em trailer global inédito.',
    releaseLabel: '28 mai 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'tfyMdo_mErc',
      title: 'Sword & Fairy: The Twin Blade - Official Global Reveal',
    },
  },
  {
    order: 36,
    title: 'Spyro: A Realm Beyond',
    description:
      'O primeiro gameplay de Spyro: A Realm Beyond foi exibido durante o show, acompanhado da confirmação da data de lançamento: 2 de abril de 2027.',
    releaseLabel: '2 abr 2027',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'b1KnVnosMNc',
      title: 'Spyro: A Realm Beyond | Gameplay Reveal Trailer',
    },
  },
  {
    order: 37,
    title: 'Sundown',
    description:
      'Sundown é um jogo de cartas colecionáveis assinado por Post Malone, anunciado para o Steam.',
    releaseLabel: 'Steam',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'ZTahlOcYGPM',
      title: 'Sundown | Extended Cinematic Reveal Trailer',
    },
  },
  {
    order: 38,
    title: 'Until Dawn 2',
    description:
      'Um novo trailer de Until Dawn 2 foi exibido com foco na personagem Yoona. O jogo chega em 28 de janeiro de 2027.',
    releaseLabel: '28 jan 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'pYV-BmN7erY',
      title: "Until Dawn 2 - Yoona's Nightmare | PS5 Games",
    },
  },
  {
    order: 39,
    title: 'Marvel Rivals — Doutor Destino (Temporada 12)',
    description:
      'O Doutor Destino (Doctor Doom) se tornará um personagem jogável em Marvel Rivals a partir de 8 de janeiro de 2027.',
    releaseLabel: '8 jan 2027',
    category: 'dlc',
    badge: 'Temporada 12',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'm9ymll6HJMk',
      title: 'Doctor Doom Joins Marvel Rivals | Season 12 Trailer',
    },
  },
  {
    order: 40,
    title: 'Nakwon: Last Paradise',
    description:
      'Um novo trailer completo de Nakwon: Last Paradise foi revelado, confirmando um teste beta marcado para 10 de março de 2027.',
    releaseLabel: 'Beta 10 mar 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'rS6yV9b-rWQ',
      title: 'TGA 2026 Full Trailer | NAKWON: LAST PARADISE',
    },
  },
  {
    order: 41,
    title: 'For The Stars',
    description:
      'O jogo de ação e ficção científica For The Stars ganhou uma versão estendida de seu trailer oficial para o The Game Awards.',
    releaseLabel: 'Em breve',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'dtNATIOes5c',
      title: 'For The Stars Official TGA Trailer | Extended Version',
    },
  },
  {
    order: 42,
    title: 'Cyberpunk: Night City Stories',
    description:
      'Night City Stories é uma série animada de antologia baseada em Cyberpunk 2077, estrelada por Keanu Reeves. A produção chega à Netflix em 2027.',
    releaseLabel: '2027',
    category: 'media',
    badge: 'Série · Netflix',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'mRmIINaUnmg',
      title: 'Cyberpunk: Night City Stories | Official Announcement Trailer',
    },
  },
  {
    order: 43,
    title: "Armored Core: Prisoner's Vigil",
    description:
      "A FromSoftware anunciou seu próximo capítulo da série Armored Core: Armored Core: Prisoner's Vigil chega em 2027.",
    releaseLabel: '2027',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'F5d_0lerlL8',
      title: "ARMORED CORE PRISONER'S VIGIL | Announcement Trailer",
    },
  },
  {
    order: 44,
    title: 'Judas',
    description:
      'Judas, o próximo jogo de Ken Levine (criador de BioShock), reapareceu com um novo trailer inédito e previsão de lançamento para 2027.',
    releaseLabel: '2027',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'mjnP7ZsvyFI',
      title: 'Judas – Trailer #3 | Friend or Foe',
    },
  },
  {
    order: 45,
    title: 'Honkai: Star Rail × Tifa (Final Fantasy)',
    description:
      'Tifa, de Final Fantasy, chegará como personagem em Honkai: Star Rail no terceiro trimestre de 2027.',
    releaseLabel: '3º tri 2027',
    category: 'dlc',
    badge: 'Colaboração',
    highlight: false,
    media: {
      type: 'youtube',
      id: '6o72hUnNNEY',
      title: 'The Game Awards Show Video: "Two Starry Skies, One Encounter" | Honkai: Star Rail',
    },
  },
  {
    order: 46,
    title: 'Cinder City',
    description:
      'Cinder City exibiu um trailer cinematográfico oficial e confirmou um playtest global previsto para março de 2027.',
    releaseLabel: 'Playtest mar 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'Rx4V3-hKVp4',
      title: '[CINDER CITY] Official Cinematic Trailer | The Game Awards 2026',
    },
  },
  {
    order: 47,
    title: 'Nekome: Nazi Hunter',
    description:
      'Nekome: Nazi Hunter recebeu um novo trailer no TGA 2026 e tem estreia marcada para o início de 2027.',
    releaseLabel: 'Início de 2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'pJcbZVpxORc',
      title: 'Nekome: Nazi Hunter | No Wrong Way to Kill a Nazi (The Game Awards Trailer)',
    },
  },
  {
    order: 48,
    title: 'Persona 6',
    description:
      'Um vislumbre bem breve de Persona 6 foi exibido de surpresa durante uma apresentação musical dedicada aos jogos anteriores da série.',
    releaseLabel: 'Prévia surpresa',
    category: 'game',
    highlight: true,
    media: {
      type: 'tweet',
      id: '2131231721160945911',
      title: 'Prévia de Persona 6 durante a apresentação musical no TGA 2026',
    },
  },
  {
    order: 49,
    title: 'Resident Evil Veronica',
    description:
      'A Capcom compartilhou um novo trailer de Resident Evil Veronica, revelando mais detalhes do remake de Code Veronica e confirmando a janela de lançamento para o outono norte-americano de 2027 (final de 2027).',
    releaseLabel: 'Final de 2027',
    category: 'game',
    highlight: true,
    media: {
      type: 'tweet',
      id: '2131232501129413026',
      title: 'Novo trailer de Resident Evil Veronica (remake de Code Veronica)',
    },
  },
  {
    order: 50,
    title: 'Crossfire',
    description:
      'Crossfire, a aventura cinematográfica de ação tática desenvolvida pela That’s No Moon, será lançada em 2027.',
    releaseLabel: '2027',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: '1EkOPpHI8i0',
      title: 'CROSSFIRE | Xenobot Affliction Trailer',
    },
  },
  {
    order: 51,
    title: 'Dawnfire',
    description:
      'Dawnfire é um novo título anunciado para todas as plataformas e já pode ser adicionado à lista de desejos.',
    releaseLabel: 'Lista de desejos aberta',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'rPyDxnRFneM',
      title: 'Dawnfire | Announce Trailer',
    },
  },
  {
    order: 52,
    title: 'Secret Level — 2ª Temporada',
    description:
      'Uma nova temporada da série antológica Secret Level foi confirmada com um teaser e estreia prevista para 2027 no Prime Video.',
    releaseLabel: '2027',
    category: 'media',
    badge: 'Série · Prime Video',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'qGTQS8epr0M',
      title: 'Secret Level Season 2 - Teaser | Prime',
    },
  },
  {
    order: 53,
    title: 'Injustice 3',
    description:
      'Injustice 3 foi oficialmente confirmado com data de lançamento marcada para 27 de abril de 2027. Quem fizer a pré-venda garante Arlequina (Harley Quinn) e acesso antecipado.',
    releaseLabel: '27 abr 2027',
    category: 'game',
    highlight: true,
    media: {
      type: 'youtube',
      id: 'gkBKupFHmWc',
      title: 'Injustice 3 | Official Reveal Trailer',
    },
  },
  {
    order: 54,
    title: 'Star Wars: Knights of the Old Republic Remake',
    description:
      'O novo trailer de Star Wars: Knights of the Old Republic Remake confirmou o lançamento para 2027 — e o jogo chegará ao Xbox Game Pass já no primeiro dia (Day One).',
    releaseLabel: '2027',
    category: 'game',
    gamePassDayOne: true,
    highlight: true,
    media: {
      type: 'youtube',
      id: 'NmhPnuzCcqk',
      title: 'Knights of the Old Republic Remake™ | Announcement Trailer',
    },
  },
  {
    order: 55,
    title: 'Forza Horizon 6: Racers Paradise',
    description:
      'Racers Paradise foi revelada como a primeira grande expansão de Forza Horizon 6.',
    releaseLabel: 'Expansão',
    category: 'dlc',
    badge: 'Xbox · Expansão',
    highlight: true,
    media: {
      type: 'youtube',
      id: '1pM1-WsXtVs',
      title: 'Forza Horizon 6: Racers Paradise – Official Expansion Reveal Trailer',
    },
  },
  {
    order: 56,
    title: 'Soulframe: Open Preludes',
    description:
      'Um novo trailer oficial foi revelado para Soulframe: Open Preludes.',
    releaseLabel: 'Open Preludes',
    category: 'game',
    highlight: false,
    media: {
      type: 'youtube',
      id: 'yShQhpGjqm4',
      title: 'Soulframe | Open Preludes - The Game Awards 2026 Official Trailer',
    },
  },
  {
    order: 57,
    title: 'Novo Phoenix Wright: Ace Attorney',
    description:
      'A Capcom confirmou que um novo jogo da franquia Phoenix Wright: Ace Attorney está oficialmente em desenvolvimento.',
    releaseLabel: 'Em desenvolvimento',
    category: 'game',
    highlight: true,
    media: {
      type: 'tweet',
      id: '2131239672130998279',
      title: 'Confirmação oficial de novo Phoenix Wright: Ace Attorney em desenvolvimento',
    },
  },
];

export const TGA_WINNER_CATEGORIES = [
  {
    id: 'goty',
    category: 'Jogo do Ano',
    originalCategory: 'Game of the Year',
    featured: true,
    winner: { name: 'Grand Theft Auto VI', studio: 'Rockstar Games' },
    nominees: [
      { name: '007 First Light', studio: 'IO Interactive' },
      { name: 'Control Resonant', studio: 'Remedy / Annapurna' },
      { name: 'Grand Theft Auto VI', studio: 'Rockstar Games', winner: true },
      { name: 'Phantom Blade Zero', studio: 'S-GAME' },
      { name: 'Resident Evil Requiem', studio: 'Capcom' },
      { name: 'The Legend of Zelda: Ocarina of Time', studio: 'Nintendo' },
    ],
  },
  {
    id: 'best-direction',
    category: 'Melhor Direção de Jogo',
    originalCategory: 'Best Game Direction',
    winner: { name: 'Grand Theft Auto VI', studio: 'Rockstar Games' },
    nominees: [
      { name: 'Control Resonant', studio: 'Remedy / Annapurna' },
      { name: 'Grand Theft Auto VI', studio: 'Rockstar Games', winner: true },
      { name: 'Phantom Blade Zero', studio: 'S-GAME' },
      { name: 'Pragmata', studio: 'Capcom' },
      { name: 'Resident Evil Requiem', studio: 'Capcom' },
    ],
  },
  {
    id: 'best-narrative',
    category: 'Melhor Narrativa',
    originalCategory: 'Best Narrative',
    winner: { name: 'Grand Theft Auto VI', studio: 'Rockstar Games' },
    nominees: [
      { name: '007 First Light', studio: 'IO Interactive' },
      { name: 'Control Resonant', studio: 'Remedy Entertainment / Annapurna' },
      { name: 'Grand Theft Auto VI', studio: 'Rockstar Games', winner: true },
      { name: 'Resident Evil Requiem', studio: 'Capcom' },
      { name: 'The Blood of Dawnwalker', studio: 'Rebel Wolves / Bandai Namco' },
    ],
  },
  {
    id: 'best-art',
    category: 'Melhor Direção de Arte',
    originalCategory: 'Best Art Direction',
    winner: { name: 'The Legend of Zelda: Ocarina of Time', studio: 'Nintendo' },
    nominees: [
      { name: 'Control Resonant', studio: 'Remedy / Annapurna' },
      { name: 'Grand Theft Auto VI', studio: 'Rockstar Games' },
      { name: 'Mouse: P.I. For Hire', studio: 'Fumi / PlaySide' },
      { name: 'Phantom Blade Zero', studio: 'S-GAME' },
      { name: 'The Legend of Zelda: Ocarina of Time', studio: 'Nintendo', winner: true },
    ],
  },
  {
    id: 'best-music',
    category: 'Melhor Trilha Sonora e Música',
    sponsor: 'Apresentado por Spotify',
    originalCategory: 'Best Score & Music, Leveled up by Spotify',
    winner: { name: 'Grand Theft Auto VI', studio: 'Rockstar Games' },
    nominees: [
      { name: 'Ace Combat 8: Wings of Theve', studio: 'Bandai Namco Aces / Bandai Namco' },
      { name: 'Grand Theft Auto VI', studio: 'Rockstar Games', winner: true },
      { name: 'Mixtape', studio: 'Beethoven & Dinosaur / Annapurna' },
      { name: 'Phantom Blade Zero', studio: 'S-GAME' },
      { name: 'The Legend of Zelda: Ocarina of Time', studio: 'Nintendo' },
    ],
  },
  {
    id: 'best-audio',
    category: 'Melhor Design de Áudio',
    originalCategory: 'Best Audio Design',
    winner: { name: 'Grand Theft Auto VI', studio: 'Rockstar Games' },
    nominees: [
      { name: 'Ace Combat 8: Wings of Theve', studio: 'Bandai Namco Aces / Bandai Namco' },
      { name: 'Control Resonant', studio: 'Remedy / Annapurna' },
      { name: 'Grand Theft Auto VI', studio: 'Rockstar Games', winner: true },
      { name: 'Resident Evil Requiem', studio: 'Capcom' },
      { name: 'Star Wars: Galactic Racer', studio: 'Fuse Games / Secret Mode' },
    ],
  },
  {
    id: 'best-performance',
    category: 'Melhor Atuação',
    originalCategory: 'Best Performance',
    winner: { name: 'Manni L. Perez', studio: 'Grand Theft Auto VI' },
    nominees: [
      { name: 'Angela Sant’Albano', studio: 'Resident Evil Requiem' },
      { name: 'Liam McIntyre', studio: 'Marvel’s Wolverine' },
      { name: 'Manni L. Perez', studio: 'Grand Theft Auto VI', winner: true },
      { name: 'Patrick Gibson', studio: '007 First Light' },
      { name: 'Rahul Kohli', studio: 'Saros' },
    ],
  },
  {
    id: 'games-for-impact',
    category: 'Jogos de Impacto',
    originalCategory: 'Games for Impact',
    winner: { name: 'Big Walk', studio: 'House House / Panic' },
    nominees: [
      { name: 'Big Walk', studio: 'House House / Panic', winner: true },
      { name: 'Cairn', studio: 'The Game Bakers' },
      { name: 'Forever Ago', studio: 'Third Shift / Annapurna' },
      { name: 'Life is Strange: Reunion', studio: 'Deck Nine / Square Enix' },
      { name: 'lily’s world XD', studio: 'SonderingEmily / Kwalee' },
      { name: 'Mixtape', studio: 'Beethoven & Dinosaur / Annapurna' },
    ],
  },
  {
    id: 'best-ongoing',
    category: 'Melhor Jogo em Andamento',
    originalCategory: 'Best Ongoing',
    winner: { name: 'The Witcher 3: Wild Hunt', studio: 'CD Projekt Red' },
    nominees: [
      { name: 'Arc Raiders', studio: 'Embark Studios' },
      { name: 'Final Fantasy XIV', studio: 'Square Enix' },
      { name: 'Fortnite', studio: 'Epic Games' },
      { name: 'No Man’s Sky', studio: 'Hello Games' },
      { name: 'The Witcher 3: Wild Hunt', studio: 'CD Projekt Red', winner: true },
    ],
  },
  {
    id: 'best-community',
    category: 'Melhor Suporte à Comunidade',
    originalCategory: 'Best Community Support',
    winner: { name: 'Crimson Desert', studio: 'Pearl Abyss' },
    nominees: [
      { name: 'Crimson Desert', studio: 'Pearl Abyss', winner: true },
      { name: 'Helldivers 2', studio: 'Arrowhead Game Studio / Sony Interactive' },
      { name: 'No Man’s Sky', studio: 'Hello Games' },
      { name: 'The Witcher 3: Wild Hunt', studio: 'CD Projekt Red' },
      { name: 'Warframe', studio: 'Digital Extremes' },
    ],
  },
  {
    id: 'best-indie',
    category: 'Melhor Jogo Independente',
    originalCategory: 'Best Independent Game',
    winner: { name: 'Big Walk', studio: 'House House / Panic' },
    nominees: [
      { name: 'Big Walk', studio: 'House House / Panic', winner: true },
      { name: 'Cairn', studio: 'The Game Bakers' },
      { name: 'Denshattack!', studio: 'Undercoders / Fireshine Games' },
      { name: 'Mewgenics', studio: 'Edmund McMillen e Tyler Glaiel' },
      { name: 'Mina the Hollower', studio: 'Yacht Club Games' },
    ],
  },
  {
    id: 'best-debut-indie',
    category: 'Melhor Estreia Indie',
    originalCategory: 'Best Debut Indie',
    winner: { name: 'Orbitals', studio: 'Shapefarm / Kepler' },
    nominees: [
      { name: 'Dressmaker', studio: 'Cozy Lives / Free Lives' },
      { name: 'Esoteric Ebb', studio: 'Christoffer Bodegård / Raw Fury' },
      { name: 'Orbitals', studio: 'Shapefarm / Kepler', winner: true },
      { name: 'Replaced', studio: 'Sad Cat Studios / Thunderful' },
      { name: 'Silver Pines', studio: 'Wych Elm / Team17' },
    ],
  },
  {
    id: 'best-mobile',
    category: 'Melhor Jogo Mobile',
    originalCategory: 'Best Mobile Game',
    winner: { name: 'Where Winds Meet', studio: 'Everstone Studio / NetEase Games' },
    nominees: [
      { name: 'Arknights: Endfield', studio: 'Hypergryph / GRYPHLINE' },
      { name: 'Monster Hunter Outlanders', studio: 'TiMi Studio Group / Level Infinite' },
      { name: 'Neverness to Everness', studio: 'Hotta Studio / Perfect World Games' },
      { name: 'Pokémon Champions', studio: 'The Pokémon Works / The Pokémon Company' },
      { name: 'Where Winds Meet', studio: 'Everstone Studio / NetEase Games', winner: true },
    ],
  },
  {
    id: 'best-vr-ar',
    category: 'Melhor Jogo de VR/AR',
    originalCategory: 'Best VR/AR Game',
    winner: { name: 'Little Nightmares VR: Altered Echoes', studio: 'ICONIK / Bandai Namco' },
    nominees: [
      { name: 'Forefront', studio: 'Triangle Factory' },
      { name: 'Into the Radius 2', studio: 'CM Immersive' },
      { name: 'Little Nightmares VR: Altered Echoes', studio: 'ICONIK / Bandai Namco', winner: true },
      { name: 'Teenage Mutant Ninja Turtles: Empire City', studio: 'Cortopia Studios / Beyond Frames' },
      { name: 'Thief VR: Legacy of Shadow', studio: 'Maze Theory / Vertigo Games' },
    ],
  },
  {
    id: 'best-action',
    category: 'Melhor Jogo de Ação',
    originalCategory: 'Best Action Game',
    winner: { name: 'Phantom Blade Zero', studio: 'S-GAME' },
    nominees: [
      { name: 'Ace Combat 8: Wings of Theve', studio: 'Bandai Namco Aces / Bandai Namco' },
      { name: 'Gears of War: E-Day', studio: 'The Coalition / Xbox Game Studios' },
      { name: 'Onimusha: Way of the Sword', studio: 'Capcom' },
      { name: 'Phantom Blade Zero', studio: 'S-GAME', winner: true },
      { name: 'Saros', studio: 'Housemarque / Sony Interactive' },
    ],
  },
  {
    id: 'best-action-adventure',
    category: 'Melhor Jogo de Ação e Aventura',
    originalCategory: 'Best Action/Adventure',
    winner: { name: 'Grand Theft Auto VI', studio: 'Rockstar Games' },
    nominees: [
      { name: '007 First Light', studio: 'IO Interactive' },
      { name: 'Control Resonant', studio: 'Remedy / Annapurna' },
      { name: 'Grand Theft Auto VI', studio: 'Rockstar Games', winner: true },
      { name: 'Pragmata', studio: 'Capcom' },
      { name: 'Resident Evil Requiem', studio: 'Capcom' },
      { name: 'The Legend of Zelda: Ocarina of Time', studio: 'Nintendo' },
    ],
  },
  {
    id: 'best-rpg',
    category: 'Melhor RPG',
    originalCategory: 'Best RPG',
    winner: { name: 'The Blood of Dawnwalker', studio: 'Rebel Wolves / Bandai Namco' },
    nominees: [
      { name: 'Final Fantasy Resonance', studio: 'Lancarse / Square Enix' },
      { name: 'Fire Emblem Fortune’s Weave', studio: 'Intelligent Systems / Nintendo' },
      { name: 'Monster Hunter Stories 3: Twisted Reflection', studio: 'Capcom' },
      { name: 'The Blood of Dawnwalker', studio: 'Rebel Wolves / Bandai Namco', winner: true },
      { name: 'Trails in the Sky 2nd Chapter', studio: 'Nihon Falcom / GungHo' },
    ],
  },
  {
    id: 'best-fighting',
    category: 'Melhor Jogo de Luta',
    originalCategory: 'Best Fighting Game',
    winner: { name: 'Marvel Tōkon: Fighting Souls', studio: 'ARC System Works / Sony Interactive' },
    nominees: [
      { name: '2XKO', studio: 'Riot Games' },
      { name: 'Avatar Legends: The Fighting Game', studio: 'Gameplay Group / Paramount Games' },
      { name: 'Invincible VS', studio: 'Quarter Up / Skybound Games' },
      { name: 'Marvel Tōkon: Fighting Souls', studio: 'ARC System Works / Sony Interactive', winner: true },
      { name: 'My Hero Academia: All’s Justice', studio: 'Byking / Bandai Namco' },
    ],
  },
  {
    id: 'best-family',
    category: 'Melhor Jogo para Família',
    originalCategory: 'Best Family Game',
    winner: { name: 'Pokémon Pokopia', studio: 'Game Freak / Omega Force / Nintendo' },
    nominees: [
      { name: 'Big Walk', studio: 'House House / Panic' },
      { name: 'Lego Batman: Legacy of the Dark Knight', studio: 'TT Games / Warner Bros. Games' },
      { name: 'Nintendo Switch Sports Resort', studio: 'Nintendo' },
      { name: 'Pokémon Pokopia', studio: 'Game Freak / Omega Force / Nintendo', winner: true },
      { name: 'Yoshi and the Mysterious Book', studio: 'Good-Feel / Nintendo' },
    ],
  },
  {
    id: 'best-sim-strategy',
    category: 'Melhor Jogo de Simulação e Estratégia',
    originalCategory: 'Best Sim/Strategy',
    winner: { name: 'Pokémon Pokopia', studio: 'Game Freak / Omega Force / Nintendo' },
    nominees: [
      { name: 'Mewgenics', studio: 'Edmund McMillen e Tyler Glaiel' },
      { name: 'Planet Zoo 2', studio: 'Frontier Developments' },
      { name: 'Pokémon Pokopia', studio: 'Game Freak / Omega Force / Nintendo', winner: true },
      { name: 'Slay the Spire 2', studio: 'Mega Crit' },
      { name: 'Star Wars Zero Company', studio: 'Bit Reactor / Electronic Arts' },
    ],
  },
  {
    id: 'best-sports-racing',
    category: 'Melhor Jogo de Esportes e Corrida',
    originalCategory: 'Best Sports/Racing',
    winner: { name: 'Star Wars: Galactic Racer', studio: 'Fuse Games / Secret Mode' },
    nominees: [
      { name: 'EA Sports FC 27', studio: 'EA Vancouver / EA Romania / EA Sports' },
      { name: 'Forza Horizon 6', studio: 'Playground Games / Xbox Game Studios' },
      { name: 'Nintendo Switch Sports Resort', studio: 'Nintendo' },
      { name: 'Screamer', studio: 'Milestone' },
      { name: 'Star Wars: Galactic Racer', studio: 'Fuse Games / Secret Mode', winner: true },
    ],
  },
  {
    id: 'best-multiplayer',
    category: 'Melhor Multiplayer',
    originalCategory: 'Best Multiplayer',
    winner: { name: 'Big Walk', studio: 'House House / Panic' },
    nominees: [
      { name: 'Big Walk', studio: 'House House / Panic', winner: true },
      { name: 'Call of Duty: Modern Warfare 4', studio: 'Infinity Ward / Activision' },
      { name: 'Gears of War: E-Day', studio: 'The Coalition / Xbox Game Studios' },
      { name: 'Marathon', studio: 'Bungie / Sony Interactive' },
      { name: 'Meccha Chameleon', studio: 'Lemorion_1224' },
      { name: 'Orbitals', studio: 'Shapefarm / Kepler' },
    ],
  },
  {
    id: 'best-adaptation',
    category: 'Melhor Adaptação',
    originalCategory: 'Best Adaptation',
    winner: { name: 'Resident Evil', studio: 'Constantin / PlayStation Productions / Columbia Pictures' },
    nominees: [
      { name: 'Cyberpunk: Edgerunners 2', studio: 'Studio Trigger / CD Projekt Red / Netflix' },
      { name: 'Fallout (2ª Temporada)', studio: 'Kilter Films / Bethesda / Amazon MGM Studios' },
      { name: 'Mortal Kombat II', studio: 'New Line Cinema / Atomic Monster / Warner Bros. Pictures' },
      { name: 'The Super Mario Galaxy Movie', studio: 'Illumination / Nintendo / Universal Pictures' },
      { name: 'Resident Evil', studio: 'Constantin / PlayStation Productions / Columbia Pictures', winner: true },
    ],
  },
  {
    id: 'most-anticipated',
    category: 'Jogo Mais Aguardado',
    originalCategory: 'Most Anticipated',
    winner: { name: 'The Witcher 4', studio: 'CD Projekt Red' },
    nominees: [
      { name: 'Fable', studio: 'Playground Games / Xbox Game Studios' },
      { name: 'Final Fantasy VII Revelation', studio: 'Square Enix' },
      { name: 'God of War Laufey', studio: 'Sony Santa Monica / Sony Interactive' },
      { name: 'Resident Evil Veronica', studio: 'Capcom' },
      { name: 'The Witcher 4', studio: 'CD Projekt Red', winner: true },
    ],
  },
  {
    id: 'accessibility',
    category: 'Inovação em Acessibilidade',
    originalCategory: 'Innovation in Accessibility',
    winner: { name: 'Marvel’s Wolverine', studio: 'Insomniac / Sony Interactive' },
    nominees: [
      { name: 'Assassin’s Creed Black Flag Resynced', studio: 'Ubisoft Singapore / Ubisoft' },
      { name: 'Forza Horizon 6', studio: 'Playground Games / Xbox Game Studios' },
      { name: 'Gears of War: E-Day', studio: 'The Coalition / Xbox Game Studios' },
      { name: 'Marvel’s Wolverine', studio: 'Insomniac / Sony Interactive', winner: true },
      { name: 'Rhythm Heaven Groove', studio: 'Nintendo' },
    ],
  },
  {
    id: 'best-esports-game',
    category: 'Melhor Jogo de Esports',
    originalCategory: 'Best Esports Game',
    winner: { name: 'League of Legends', studio: 'Riot Games' },
    nominees: [
      { name: 'Counter-Strike 2', studio: 'Valve' },
      { name: 'DOTA 2', studio: 'Valve' },
      { name: 'League of Legends', studio: 'Riot Games', winner: true },
      { name: 'Mobile Legends: Bang Bang', studio: 'Moonton' },
      { name: 'Valorant', studio: 'Riot Games' },
    ],
  },
  {
    id: 'best-esports-athlete',
    category: 'Melhor Atleta de Esports',
    originalCategory: 'Best Esports Athlete',
    winner: { name: 'Yatoro', studio: 'Team Spirit' },
    nominees: [
      { name: 'Chovy', studio: 'Gen.G' },
      { name: 'Donk', studio: 'Team Spirit' },
      { name: 'Erde', studio: 'LOUD' },
      { name: 'Yatoro', studio: 'Team Spirit', winner: true },
      { name: 'ZywOo', studio: 'Team Vitality' },
    ],
  },
  {
    id: 'best-esports-team',
    category: 'Melhor Equipe de Esports',
    originalCategory: 'Best Esports Team',
    winner: { name: 'Team Vitality', studio: 'Counter-Strike 2' },
    nominees: [
      { name: 'Gen.G', studio: 'League of Legends' },
      { name: 'LOUD', studio: 'Valorant' },
      { name: 'Team Falcons', studio: 'Counter-Strike 2' },
      { name: 'Team Falcons', studio: 'Rocket League' },
      { name: 'Team Spirit', studio: 'DOTA 2' },
      { name: 'Team Vitality', studio: 'Counter-Strike 2', winner: true },
    ],
  },
  {
    id: 'content-creator',
    category: 'Criador de Conteúdo do Ano',
    originalCategory: 'Content Creator of the Year',
    winner: { name: 'iShowSpeed', studio: 'Criador de Conteúdo' },
    nominees: [
      { name: 'CDawg' },
      { name: 'Cellbit' },
      { name: 'iShowSpeed', winner: true },
      { name: 'LilSimsie' },
      { name: 'OhnePixel' },
    ],
  },
  {
    id: 'best-user-creation',
    category: 'Melhor Criação de Usuário',
    originalCategory: 'Best User Creation',
    winner: { name: 'A Dream of Silence: Revamped', studio: 'lizardphunk para Baldur’s Gate 3' },
    nominees: [
      { name: 'A Dream of Silence: Revamped', studio: 'lizardphunk para Baldur’s Gate 3', winner: true },
      { name: 'Create Aeronautics', studio: 'Simulated Team para Minecraft' },
      { name: 'Nopixel V', studio: 'Nopixel Studios para Grand Theft Auto Online' },
      { name: 'Star Wars Droid Tycoon', studio: 'FOAD para Fortnite' },
      { name: 'TTK Testing', studio: 'Sable Digital para Roblox' },
    ],
  },
];
