const celle = document.querySelectorAll('.cella');
const statoTesto = document.getElementById('stato');
const btnAzione = document.getElementById('azione-btn');
const contatorePartiteEl = document.getElementById('contatore-partite');
const chiIniziaEl = document.getElementById('chi-inizia');
const puntiGiocatoreEl = document.getElementById('punti-giocatore');
const puntiPareggiEl = document.getElementById('punti-pareggi');
const puntiPcEl = document.getElementById('punti-pc');
const selectDifficolta = document.getElementById('difficolta');

const recordVintiEl = document.getElementById('record-vinti');
const recordPareggiEl = document.getElementById('record-pareggi');
const recordPersiEl = document.getElementById('record-persi');
const btnAzzeraRecord = document.getElementById('azzera-record');

const SIMBOLO_GIOCATORE = '❄️';
const SIMBOLO_PC = '⛄';
const MAX_PARTITE = 5;

let partitaCorrente = 1;
let puntiGiocatore = 0;
let puntiPc = 0;
let puntiPareggi = 0;

let tabellone = ['', '', '', '', '', '', '', '', ''];
let roundAttivo = true;
let turnoGiocatore = true;

const combinazioniVincenti = [
  new Array(0, 1, 2),
  new Array(3, 4, 5),
  new Array(6, 7, 8),
  new Array(0, 3, 6),
  new Array(1, 4, 7),
  new Array(2, 5, 8),
  new Array(0, 4, 8),
  new Array(2, 4, 6)
];

let record = JSON.parse(localStorage.getItem('trisRecord')) || {
  vinti: 0,
  pareggi: 0,
  persi: 0
};

function aggiornaGraficaRecord() {
  if (recordVintiEl) recordVintiEl.textContent = record.vinti;
  if (recordPareggiEl) recordPareggiEl.textContent = record.pareggi;
  if (recordPersiEl) recordPersiEl.textContent = record.persi;
}

function aggiornaContatore(roundFinito = false) {
  const rimanenti = roundFinito ? MAX_PARTITE - partitaCorrente : MAX_PARTITE - partitaCorrente + 1;
  if (rimanenti === 0) {
    contatorePartiteEl.textContent = 'Tutte e 5 le partite completate!';
  } else if (rimanenti === 1) {
    contatorePartiteEl.textContent = `Partita ${partitaCorrente} di ${MAX_PARTITE} — Ultima partita!`;
  } else {
    contatorePartiteEl.textContent = `Partita ${partitaCorrente} di ${MAX_PARTITE} — Mancano ${rimanenti} partite`;
  }
}

function gestisciClick(e) {
  const cella = e.target;
  const indice = parseInt(cella.getAttribute('data-indice'), 10);

  if (tabellone[indice] !== '' || !roundAttivo || !turnoGiocatore) return;

  effettuaMossa(indice, SIMBOLO_GIOCATORE);

  if (roundAttivo) {
    turnoGiocatore = false;
    statoTesto.textContent = `Il PC (${SIMBOLO_PC}) sta pensando...`;
    setTimeout(mossaPc, 450);
  }
}

function effettuaMossa(indice, simbolo) {
  tabellone[indice] = simbolo;
  celle[indice].textContent = simbolo;
  controllaRisultato(simbolo);
}

function mossaPc() {
  if (!roundAttivo) return;

  const livello = selectDifficolta ? selectDifficolta.value : 'medio';
  let mossa = null;

  if (livello === 'facile') {
    mossa = mossaCasuale();
  } else if (livello === 'medio') {
    mossa = trovaMossaDecisiva(SIMBOLO_PC);
    if (mossa === null) mossa = trovaMossaDecisiva(SIMBOLO_GIOCATORE);
    if (mossa === null && tabellone.at(4) === '') mossa = 4;
    if (mossa === null) mossa = mossaCasuale();
  } else {
    mossa = trovaMossaMiglioreMinimax();
  }

  effettuaMossa(mossa, SIMBOLO_PC);

  if (roundAttivo) {
    turnoGiocatore = true;
    statoTesto.textContent = `Tocca a te (${SIMBOLO_GIOCATORE})`;
  }
}

function mossaCasuale() {
  const libere = tabellone
    .map((val, idx) => (val === '' ? idx : null))
    .filter(val => val !== null);
  return libere[Math.floor(Math.random() * libere.length)];
}

function trovaMossaDecisiva(simbolo) {
  for (const combo of combinazioniVincenti) {
    const [a, b, c] = combo;
    const valori = [tabellone[a], tabellone[b], tabellone[c]];
    if (valori.filter(v => v === simbolo).length === 2 && valori.includes('')) {
      return combo[valori.indexOf('')];
    }
  }
  return null;
}

function trovaMossaMiglioreMinimax() {
  if (tabellone.every(c => c === '')) {
    const aperture = new Array(0, 2, 4, 6, 8);
    return aperture[Math.floor(Math.random() * aperture.length)];
  }

  let migliorPunteggio = -Infinity;
  let mossaMigliore = null;

  for (let i = 0; i < 9; i++) {
    if (tabellone[i] === '') {
      tabellone[i] = SIMBOLO_PC;
      let punteggio = minimax(tabellone, 0, false);
      tabellone[i] = '';
      if (punteggio > migliorPunteggio) {
        migliorPunteggio = punteggio;
        mossaMigliore = i;
      }
    }
  }
  return mossaMigliore;
}

function valutaScacchiera(stato) {
  for (const [a, b, c] of combinazioniVincenti) {
    if (stato[a] && stato[a] === stato[b] && stato[a] === stato[c]) {
      return stato[a] === SIMBOLO_PC ? 10 : -10;
    }
  }
  return 0;
}

function minimax(stato, profondita, isMassimizzante) {
  const punteggio = valutaScacchiera(stato);
  if (punteggio === 10) return punteggio - profondita;
  if (punteggio === -10) return punteggio + profondita;
  if (!stato.includes('')) return 0;

  if (isMassimizzante) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (stato[i] === '') {
        stato[i] = SIMBOLO_PC;
        best = Math.max(best, minimax(stato, profondita + 1, false));
        stato[i] = '';
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (stato[i] === '') {
        stato[i] = SIMBOLO_GIOCATORE;
        best = Math.min(best, minimax(stato, profondita + 1, true));
        stato[i] = '';
      }
    }
    return best;
  }
}

function controllaRisultato(ultimoSimbolo) {
  let comboVincente = null;

  for (const combo of combinazioniVincenti) {
    const [a, b, c] = combo;
    if (tabellone[a] && tabellone[a] === tabellone[b] && tabellone[a] === tabellone[c]) {
      comboVincente = combo;
      break;
    }
  }

  if (comboVincente) {
    roundAttivo = false;
    comboVincente.forEach(idx => celle[idx].classList.add('vincente'));

    if (ultimoSimbolo === SIMBOLO_GIOCATORE) {
      puntiGiocatore++;
      puntiGiocatoreEl.textContent = puntiGiocatore;
      statoTesto.textContent = 'Hai vinto questo round!';
      statoTesto.className = 'vittoria';
    } else {
      puntiPc++;
      puntiPcEl.textContent = puntiPc;
      statoTesto.textContent = 'Hai perso questo round!';
      statoTesto.className = 'sconfitta';
    }
    fineRound();
    return;
  }

  if (!tabellone.includes('')) {
    roundAttivo = false;
    puntiPareggi++;
    puntiPareggiEl.textContent = puntiPareggi;
    statoTesto.textContent = 'Pareggio in questo round!';
    statoTesto.className = 'pareggio';
    fineRound();
  }
}

function fineRound() {
  aggiornaContatore(true);
  if (partitaCorrente < MAX_PARTITE) {
    btnAzione.textContent = `Vai alla partita ${partitaCorrente + 1} di 5`;
    btnAzione.classList.remove('nascosto');
  } else {
    mostraRisultatoFinale();
  }
}

function mostraRisultatoFinale() {
  if (chiIniziaEl) chiIniziaEl.textContent = 'Torneo concluso';
  if (puntiGiocatore > puntiPc) {
    statoTesto.textContent = `🏆 VITTORIA! Hai vinto ${puntiGiocatore} a ${puntiPc}!`;
    statoTesto.className = 'vittoria';
    record.vinti++;
  } else if (puntiPc > puntiGiocatore) {
    statoTesto.textContent = `❌ SCONFITTA! Il PC ha vinto ${puntiPc} a ${puntiGiocatore}!`;
    statoTesto.className = 'sconfitta';
    record.persi++;
  } else {
    statoTesto.textContent = `🤝 PAREGGIO! Finita ${puntiGiocatore} a ${puntiPc}!`;
    statoTesto.className = 'pareggio';
    record.pareggi++;
  }

  localStorage.setItem('trisRecord', JSON.stringify(record));
  aggiornaGraficaRecord();

  btnAzione.textContent = 'Nuovo torneo da 5';
  btnAzione.classList.remove('nascosto');
}

function resetTorneoCompleto() {
  partitaCorrente = 1;
  puntiGiocatore = 0;
  puntiPc = 0;
  puntiPareggi = 0;
  puntiGiocatoreEl.textContent = '0';
  puntiPcEl.textContent = '0';
  puntiPareggiEl.textContent = '0';
  preparaNuovoRound();
}

function gestisciBottoneAzione() {
  if (partitaCorrente < MAX_PARTITE) {
    partitaCorrente++;
    preparaNuovoRound();
  } else {
    resetTorneoCompleto();
  }
}

function preparaNuovoRound() {
  tabellone = ['', '', '', '', '', '', '', '', ''];
  roundAttivo = true;
  aggiornaContatore(false);
  statoTesto.className = '';
  btnAzione.classList.add('nascosto');

  celle.forEach(cella => {
    cella.textContent = '';
    cella.className = 'cella';
  });

  const iniziaPc = partitaCorrente % 2 === 0;

  if (iniziaPc) {
    turnoGiocatore = false;
    if (chiIniziaEl) chiIniziaEl.textContent = `Partita pari: inizia il PC (${SIMBOLO_PC})`;
    statoTesto.textContent = `Il PC (${SIMBOLO_PC}) apre il round...`;
    setTimeout(mossaPc, 600);
  } else {
    turnoGiocatore = true;
    if (chiIniziaEl) chiIniziaEl.textContent = `Partita dispari: inizi tu (${SIMBOLO_GIOCATORE})`;
    statoTesto.textContent = `Tocca a te (${SIMBOLO_GIOCATORE})`;
  }
}

function creaSfondoInvernale() {
  const contenitore = document.getElementById('sfondo-invernale');
  if (!contenitore) return;

  const numeroFiocchi = 60;

  for (let i = 0; i < numeroFiocchi; i++) {
    const el = document.createElement('span');
    el.classList.add('elemento-fluttuante');
    el.textContent = '❄️';

    el.style.left = Math.random() * 100 + 'vw';
    el.style.fontSize = (Math.random() * 1.8 + 1.7) + 'rem';
    el.style.animationDuration = (Math.random() * 8 + 7) + 's';
    el.style.animationDelay = '-' + (Math.random() * 15) + 's';

    contenitore.appendChild(el);
  }
}

celle.forEach(cella => cella.addEventListener('click', gestisciClick));
btnAzione.addEventListener('click', gestisciBottoneAzione);
if (selectDifficolta) selectDifficolta.addEventListener('change', resetTorneoCompleto);

if (btnAzzeraRecord) {
  btnAzzeraRecord.addEventListener('click', () => {
    record = { vinti: 0, pareggi: 0, persi: 0 };
    localStorage.setItem('trisRecord', JSON.stringify(record));
    aggiornaGraficaRecord();
  });
}

aggiornaGraficaRecord();
creaSfondoInvernale();



