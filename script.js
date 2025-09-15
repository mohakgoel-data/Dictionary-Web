document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('dictionary-form');
    const input = document.getElementById('word-input');
    const resultsContainer = document.getElementById('results');
    const wotdDetails = document.getElementById('wotd-details');
    const historyDropdown = document.getElementById('history-dropdown');

    let searchHistory = [];

    const specialDays = [
        { date: '08-15', word: 'freedom', occasion: 'Independence Day' },
        { date: '01-26', word: 'constitution', occasion: 'Republic Day' },
        { date: '01-01', word: 'resolution', occasion: 'New Year' },
        { date: '12-25', word: 'joy', occasion: 'Christmas' },
        { date: '02-14', word: 'love', occasion: "Valentine's Day" }
    ];

    const fallbackWords = [
        'wonderful', 'amazing', 'brilliant', 'creative', 'peaceful',
        'beautiful', 'fantastic', 'excellent', 'remarkable', 'outstanding'
    ];

    function getTodaysWord() {
        const today = new Date();
        const todayStr = `${String(today.getMonth()+1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        // const spday="08-15"(for testing independence day)
        const specialDay = specialDays.find(day => day.date === todayStr);
        if (specialDay) {
            return { word: specialDay.word, occasion: specialDay.occasion };
        }
        
        const randomWord = fallbackWords[Math.floor(Math.random() * fallbackWords.length)];
        return { word: randomWord, occasion: null };
    }

    async function fetchWordData(word) {
        try {
            const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('API fetch failed:', error);
            return null;
        }
    }

    async function showWordOfDay() {
        wotdDetails.innerHTML = '<div>Loading...</div>';
        
        const { word, occasion } = getTodaysWord();
        const data = await fetchWordData(word);
        
        if (!data || !data[0]) {
            wotdDetails.innerHTML = `
                <h3>Serendipity</h3>
                <div class="definition">A pleasant surprise or fortunate accident.</div>
            `;
            return;
        }

        const entry = data[0];
        let html = '';
        
        html += `<h3>${word}</h3>`;
        
        if (entry.phonetics && entry.phonetics.length > 0) {

            const phoneticWithText = entry.phonetics.find(p => p.text);
 
            const phoneticWithAudio = entry.phonetics.find(p => p.audio);
            
            if (phoneticWithText) {
                html += `<div class="pronunciation">/${phoneticWithText.text}/`;

                if (phoneticWithAudio && phoneticWithAudio.audio) {
                    html += ` <button class="audio-btn" onclick="playAudio('${phoneticWithAudio.audio}')">🔊</button>`;
                }
                html += '</div>';
            } else if (phoneticWithAudio && phoneticWithAudio.audio) {

                html += `<div class="pronunciation">`;
                html += ` <button class="audio-btn" onclick="playAudio('${phoneticWithAudio.audio}')">🔊 Listen</button>`;
                html += '</div>';
            }
        }
        
        if (entry.meanings && entry.meanings[0] && entry.meanings[0].definitions[0]) {
            const definition = entry.meanings[0].definitions[0].definition;
            html += `<div class="definition">${definition}</div>`;
        }
        
        if (occasion) {
            html += `<div style="margin-top: 16px; opacity: 0.9;">🎉 Today is ${occasion}!</div>`;
        }
        
        wotdDetails.innerHTML = html;
    }

    function displayResults(data, word) {
        if (!data || data.length === 0) {
            resultsContainer.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #e74c3c;">
                    <div style="font-size: 3em; margin-bottom: 16px;">📚</div>
                    <h3>Word not found</h3>
                    <p>Please try searching for another word.</p>
                </div>
            `;
            resultsContainer.style.display = 'block';

            document.getElementById('word-of-day').classList.add('centered');
            return;
        }

        const entry = data[0];
        let html = '';
        
        html += `<div class="word-title">${word}</div>`;
        
        if (entry.phonetics && entry.phonetics.length > 0) {

            const phoneticWithText = entry.phonetics.find(p => p.text);

            const phoneticWithAudio = entry.phonetics.find(p => p.audio);
            
            html += `<div class="pronunciation">`;
            
            if (phoneticWithText) {
                html += `<strong>Pronunciation:</strong> /${phoneticWithText.text}/`;
            }
            
            if (phoneticWithAudio && phoneticWithAudio.audio) {
                html += ` <button class="results-audio-btn" onclick="playAudio('${phoneticWithAudio.audio}')">🔊 Play</button>`;
            }
            
            if (!phoneticWithText && phoneticWithAudio && phoneticWithAudio.audio) {
                html += `<strong>Pronunciation:</strong> <button class="results-audio-btn" onclick="playAudio('${phoneticWithAudio.audio}')">🔊 Listen</button>`;
            }
            
            html += '</div>';
        }
        
        if (entry.meanings && entry.meanings.length > 0) {
            entry.meanings.forEach(meaning => {
                html += `<div class="meaning">`;
                html += `<h3>${meaning.partOfSpeech}</h3>`;
                
                // 
                meaning.definitions.forEach((def, index) => {
                    if (index < 3) { 
                        html += `<p><strong>Definition:</strong> ${def.definition}</p>`;
                        
                        if (def.example) {
                            html += `<div class="example-box">"${def.example}"</div>`;
                        }
                    }
                });
                
                html += `</div>`;
            });
        }
        
        let allSynonyms = [];
        if (entry.meanings) {
            entry.meanings.forEach(meaning => {
                if (meaning.synonyms) {
                    allSynonyms = allSynonyms.concat(meaning.synonyms);
                }
            });
        }
        
        if (allSynonyms.length > 0) {
            allSynonyms = [...new Set(allSynonyms)].slice(0, 8);
            html += `<div class="synonyms">`;
            html += `<strong>Synonyms:</strong><br>`;
            allSynonyms.forEach(synonym => {
                html += `<span class="synonym-pill">${synonym}</span>`;
            });
            html += `</div>`;
        }
        
        resultsContainer.innerHTML = html;
        resultsContainer.style.display = 'block';
        
        document.getElementById('word-of-day').classList.remove('centered');
        
        resultsContainer.scrollIntoView({ behavior: 'smooth' });
    }
    function updateHistory(word) {
        if (!searchHistory.includes(word)) {
            searchHistory.unshift(word);
            if (searchHistory.length > 5) {
                searchHistory.pop();
            }
        }
    }

    function showHistory() {
        if (searchHistory.length === 0) {
            historyDropdown.style.display = 'none';
            return;
        }
        
        let html = '<div class="history-title">Recent searches</div>';
        searchHistory.forEach(word => {
            html += `<div class="dropdown-item" data-word="${word}">🕑 ${word}</div>`;
        });
        
        historyDropdown.innerHTML = html;
        historyDropdown.style.display = 'block';

        historyDropdown.querySelectorAll('.dropdown-item').forEach(item => {
            item.addEventListener('click', function() {
                const word = this.getAttribute('data-word');
                input.value = word;
                historyDropdown.style.display = 'none';
                searchWord(word);
            });
        });
    }

    function hideHistory() {
        setTimeout(() => {
            historyDropdown.style.display = 'none';
        }, 200);
    }

    async function searchWord(word) {
        if (!word.trim()) return;
        
        updateHistory(word);
        const data = await fetchWordData(word);
        displayResults(data, word);
    }

    form.addEventListener('submit', function(e) {
        e.preventDefault();
        const word = input.value.trim();
        searchWord(word);
    });

    input.addEventListener('focus', showHistory);
    input.addEventListener('blur', hideHistory);

    document.getElementById('word-of-day').classList.add('centered');
    showWordOfDay();
});

function playAudio(audioUrl) {
    if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.play().catch(error => {
            console.error('Audio playback failed:', error);
        });
    }
}