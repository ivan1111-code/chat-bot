
const Store = {
    numbers: [],
    variables: {},
    lastUserMessage: '',
    lastResult: null,
    currentNumbers: [],
    started: false,
    expectation: 'start'
};

class Message {
    constructor(text, from) {
        this.text = text;
        this.from = from;
        this.send();
    }

    send() {
        const container = document.getElementById('messages-container');
        const div = document.createElement('div');
        div.className = `message-${this.from}`;
        div.innerHTML = `<p>${this.text}</p>`;
        container.appendChild(div);
        
        const section = document.getElementById('message-section');
        section.scrollTop = section.scrollHeight;
    }
}

class UserInput {
    constructor() {
        this.input = document.getElementById('user-text');
        this.button = document.getElementById('user-send-button');
        
        this.input.addEventListener('input', () => this.updateButton());
        this.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !this.button.disabled) {
                e.preventDefault();
                this.send();
            }
            if (e.key === 'ArrowUp' && this.input.value === '') {
                this.input.value = Store.lastUserMessage;
                this.updateButton();
            }
        });
        this.button.addEventListener('click', () => this.send());
        this.updateButton();
        this.input.focus();
    }

    updateButton() {
        const hasText = this.input.value.trim().length > 0;
        this.button.disabled = !hasText;
    }

    send() {
        const text = this.input.value.trim();
        if (!text) return;
        
        Store.lastUserMessage = text;
        this.input.value = '';
        this.updateButton();
        this.input.focus();

        new Message(text, 'user');
        

        this.showTyping();
        

        setTimeout(() => {
            this.hideTyping();
            const response = this.getBotResponse(text);
            new Message(response, 'bot');
        }, 500);
    }

    showTyping() {
        const typing = document.getElementById('typing-indicator');
        const container = document.getElementById('messages-container');

        container.appendChild(typing);
        typing.style.display = 'flex';
        const section = document.getElementById('message-section');
        section.scrollTop = section.scrollHeight;
    }

    hideTyping() {
        const typing = document.getElementById('typing-indicator');
        typing.style.display = 'none';
    }

    getBotResponse(msg) {

        if (msg === '/start') {
            Store.started = true;
            Store.expectation = 'any';
            return 'Привет, меня зовут Чат-бот, а как зовут тебя?';
        }

        if (!Store.started) {
            return 'Введите команду /start, для начала общения';
        }

        if (msg === '/stop') {
            Store.started = false;
            Store.expectation = 'start';
            return 'Всего доброго, если хочешь поговорить пиши /start';
        }

        if (msg.startsWith('/name:')) {
            const name = msg.slice(6).trim();
            if (name) {
                Store.expectation = 'any';
                return `Привет ${name}, приятно познакомится. Я умею считать, введи числа которые надо посчитать`;
            }
            return 'Введите имя после команды /name:';
        }

        if (msg.startsWith('/set:')) {
            const match = msg.match(/\/set:\s*(\w+)\s*=\s*(.+)/);
            if (match) {
                const name = match[1];
                const value = parseInt(match[2].trim());
                if (!isNaN(value)) {
                    Store.variables[name] = value;
                    return `Переменная ${name} = ${value} сохранена`;
                }
                return 'Неверное значение переменной';
            }
            return 'Неверный формат /set: x = 100';
        }

        if (msg.startsWith('/numbers:')) {
            let str = msg.slice(9).trim();
            
            for (let [key, val] of Object.entries(Store.variables)) {
                str = str.replace(new RegExp('\\b' + key + '\\b', 'g'), val);
            }
            
            if (str.includes('ans') && Store.lastResult !== null) {
                str = str.replace(/\bans\b/g, Store.lastResult);
            }
            
            const result = this.parseNumbers(str);
            if (result.error) {
                return result.error;
            }
            
            Store.currentNumbers = result.numbers;
            Store.expectation = 'action';
            return `Числа приняты. Введи действие: +, -, *, /, gcd, avg, min, max`;
        }

        if (Store.expectation === 'action') {
            const actions = ['+', '-', '*', '/', 'gcd', 'avg', 'min', 'max'];
            if (actions.includes(msg)) {
                const result = this.calculate(Store.currentNumbers, msg);
                if (typeof result === 'string' && result.startsWith('Ошибка')) {
                    return result;
                }
                Store.lastResult = result;
                Store.expectation = 'any';
                const displayResult = typeof result === 'number' ? Number(result.toFixed(4)) : result;
                return `Результат: ${displayResult}`;
            }
        }

        return 'Я не понимаю, введите другую команду!';
    }

    parseNumbers(input) {
        let numbers = [];
        
        const rangeRegex = /(\d+)\.\.\.?(\d+)/g;
        let match;
        let lastIndex = 0;
        
        while ((match = rangeRegex.exec(input)) !== null) {
            const start = parseInt(match[1]);
            const end = parseInt(match[2]);
            
            if (start > end) {
                return { error: 'Неверный формат ввода' };
            }
            
            const before = input.substring(lastIndex, match.index);
            if (before.trim()) {
                const parts = before.split(/[,;\s]+/).filter(s => s.trim());
                for (let p of parts) {
                    const num = parseInt(p);
                    if (isNaN(num)) return { error: 'Вводите только целые числа' };
                    numbers.push(num);
                }
            }
            
            for (let i = start; i <= end; i++) {
                numbers.push(i);
            }
            
            lastIndex = match.index + match[0].length;
        }
        
        const remaining = input.substring(lastIndex);
        if (remaining.trim()) {
            const parts = remaining.split(/[,;\s]+/).filter(s => s.trim());
            for (let p of parts) {
                const num = parseInt(p);
                if (isNaN(num)) return { error: 'Вводите только целые числа' };
                numbers.push(num);
            }
        }
        
        if (numbers.length === 0) {
            return { error: 'Неверный формат ввода' };
        }
        
        return { numbers };
    }

    calculate(numbers, operation) {
        if (!numbers || numbers.length === 0) {
            return 'Нет чисел для операции';
        }

        switch(operation) {
            case '+': 
                return numbers.reduce((a, b) => a + b, 0);
            case '-': 
                return numbers.reduce((a, b) => a - b);
            case '*': 
                return numbers.reduce((a, b) => a * b, 1);
            case '/': {
                if (numbers.slice(1).some(n => n === 0)) {
                    return 'Ошибка: деление на ноль';
                }
                return numbers.reduce((a, b) => a / b);
            }
            case 'gcd': {
                const gcd = (a, b) => {
                    a = Math.abs(a);
                    b = Math.abs(b);
                    while (b) {
                        [a, b] = [b, a % b];
                    }
                    return a;
                };
                return numbers.reduce((a, b) => gcd(a, b));
            }
            case 'avg': 
                return numbers.reduce((a, b) => a + b, 0) / numbers.length;
            case 'min': 
                return Math.min(...numbers);
            case 'max': 
                return Math.max(...numbers);
            default: 
                return 'Неизвестная операция';
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('messages-container');
    const typing = document.createElement('div');
    typing.id = 'typing-indicator';
    typing.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
    container.appendChild(typing);
    
    new UserInput();
});