document.addEventListener("DOMContentLoaded", () => {
  // --- DOM ELEMENTS ---
  const loginBtn = document.getElementById("loginBtn");
  const usernameInput = document.getElementById("usernameInput");
  const loginScreen = document.getElementById("loginScreen");
  const chatScreen = document.getElementById("chatScreen");
  const messagesEl = document.getElementById("messages");
  const messageForm = document.getElementById("messageForm");
  const messageInput = document.getElementById("messageInput");
  const userListEl = document.getElementById("userList");
  const pollsEl = document.getElementById("polls");
  const bottlesEl = document.getElementById("bottles");
  const statusEl = document.getElementById("status");
  const createPollBtn = document.getElementById("createPollBtn");
  const pollQuestionInput = document.getElementById("pollQuestionInput");
  const sendBottleBtn = document.getElementById("sendBottleBtn");
  const bottleInput = document.getElementById("bottleInput");

  let username, socket;
  const strikeCount = {}; // track user strikes

  // --- BAD WORDS & CENSOR ---
  const bannedWords = ["ass","bitch","fuck","shit"]; // extend as needed
  const leetMap = { '4':'a','@':'a','3':'e','1':'i','!':'i','0':'o','$':'s','+':'t' };
  function normalize(msg) { return msg.replace(/./g, c => leetMap[c.toLowerCase()] || c.toLowerCase()); }
  function censorMessage(msg) {
    let norm = normalize(msg);
    bannedWords.forEach(word => {
      const regex = new RegExp(`\\b${word}\\b`, "gi");
      if(regex.test(norm)){
        strikeCount[username] = (strikeCount[username] || 0) + 1;
      }
      norm = norm.replace(regex, "***");
    });
    if(strikeCount[username] >= 3) {
      alert("You have been banned for repeated cursing!");
      if(socket && socket.readyState === WebSocket.OPEN) socket.close();
      loginScreen.classList.remove("hidden");
      chatScreen.classList.add("hidden");
      return "***BANNED***";
    }
    return norm;
  }

  // --- LOGIN ---
  loginBtn.onclick = () => {
    username = usernameInput.value.trim();
    if(!username) return;
    loginScreen.classList.add("hidden");
    chatScreen.classList.remove("hidden");
    connectSocket();
  };

  // --- SOCKET ---
  function connectSocket() {
    socket = new WebSocket(`wss://low-tide.lowtide.workers.dev/ws?user=${username}`);
    socket.addEventListener("open", () => { statusEl.textContent = "online"; });
    socket.addEventListener("close", () => { statusEl.textContent = "offline"; });
    socket.addEventListener("message", e => {
      const data = JSON.parse(e.data);
      if(data.type === "message") appendMessage(data.user, data.text);
      if(data.type === "users") renderUsers(data.users);
      if(data.type === "polls") renderPolls(data.polls);
      if(data.type === "bottles") renderBottles(data.bottles);
    });
  }

  // --- SEND MESSAGE ---
  messageForm.onsubmit = e => {
    e.preventDefault();
    let text = messageInput.value.trim();
    if(!text || socket.readyState !== WebSocket.OPEN) return;
    text = censorMessage(text);
    if(text === "***BANNED***") return;
    socket.send(JSON.stringify({ type: "message", text }));
    messageInput.value = "";
  };

  // --- POLL CREATION ---
  createPollBtn.onclick = () => {
    const question = pollQuestionInput.value.trim();
    if(!question || !socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: "createPoll", question }));
    pollQuestionInput.value = "";
  };

  function renderPolls(polls) {
    pollsEl.innerHTML = "";
    polls.forEach(poll => {
      const div = document.createElement("div");
      div.className = "poll";
      div.innerHTML = `<strong>${poll.question}</strong>`;
      poll.options.forEach(opt => {
        const btn = document.createElement("button");
        btn.textContent = `${opt.text} (${opt.votes})`;
        btn.className = "pollOption";
        btn.onclick = () => votePoll(poll.id, opt.id);
        div.appendChild(btn);
      });
      pollsEl.appendChild(div);
    });
  }
  function votePoll(pollId, optionId) { socket.send(JSON.stringify({ type: "vote", pollId, optionId })); }

  // --- BOTTLE CREATION ---
  sendBottleBtn.onclick = () => {
    const text = bottleInput.value.trim();
    if(!text || !socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: "bottle", text }));
    bottleInput.value = "";
  };

  function renderBottles(bottles) {
    bottlesEl.innerHTML = "";
    bottles.forEach(b => {
      const div = document.createElement("div");
      div.className = "bottle";
      div.textContent = b.text;
      bottlesEl.appendChild(div);
    });
  }

  // --- CHAT UI ---
  function appendMessage(user, text) {
    const div = document.createElement("div");
    div.className = "message";
    div.innerHTML = `<span class="user">${user}</span> ${text}`;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderUsers(users) {
    userListEl.innerHTML = "";
    users.forEach(u => {
      const li = document.createElement("li");
      li.textContent = u;
      userListEl.appendChild(li);
    });
  }

});
