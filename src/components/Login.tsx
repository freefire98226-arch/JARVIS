import React, { useState, useEffect } from 'react';

interface LoginProps {
  onLoginSuccess: () => void;
}

const KeyAuthApp = {
  name: "DEVLOPER AMESH",
  ownerid: "fkyApkABu0",
  version: "1.0"
};

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [licenseKey, setLicenseKey] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionid, setSessionid] = useState('');
  const [showLicense, setShowLicense] = useState(false);
  const [isThemeLight, setIsThemeLight] = useState(false);

  useEffect(() => {
    initKeyAuth();
  }, []);

  const toggleTheme = () => {
    setIsThemeLight(!isThemeLight);
    document.body.classList.toggle('light', !isThemeLight);
  };

  const initKeyAuth = async () => {
    try {
      const response = await fetch("https://keyauth.win/api/1.2/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          type: "init",
          name: KeyAuthApp.name,
          ownerid: KeyAuthApp.ownerid,
          ver: KeyAuthApp.version,
          hash: "amesh123",
          enckey: "ameshkey123"
        })
      });
      const data = await response.json();
      if (data.success) {
        setSessionid(data.sessionid);
      } else {
        setError(data.message || "Init Failed");
      }
    } catch (err) {
      setError("KeyAuth Init Failed");
    }
  };

  const handleError = (msg: string) => {
    setError(msg);
    setSuccess('');
  };

  const handleSuccess = (msg: string) => {
    setSuccess(msg);
    setError('');
  };

  const activateLicense = async () => {
    if (!licenseKey) { handleError("Enter License Key"); return; }
    if (!sessionid) { handleError("KeyAuth Not Initialized"); return; }

    try {
      const response = await fetch("https://keyauth.win/api/1.2/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          type: "license",
          key: licenseKey,
          sessionid: sessionid,
          name: KeyAuthApp.name,
          ownerid: KeyAuthApp.ownerid
        })
      });
      const data = await response.json();
      if (data.success) {
        handleSuccess("License Activated Successfully");
        const speech = new SpeechSynthesisUtterance("License activated successfully");
        window.speechSynthesis.speak(speech);
        setTimeout(onLoginSuccess, 1500);
      } else {
        handleError(data.message || "Invalid License");
      }
    } catch (err) {
      handleError("License Server Error");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionid) { handleError("KeyAuth Not Ready"); return; }
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch("https://keyauth.win/api/1.2/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          type: "login",
          username: username,
          pass: password,
          sessionid: sessionid,
          name: KeyAuthApp.name,
          ownerid: KeyAuthApp.ownerid
        })
      });
      const data = await response.json();
      setIsLoading(false);

      if (data.success) {
        handleSuccess("Login Successful!");
        const speech = new SpeechSynthesisUtterance("Welcome to DEVLOPER AMESH");
        window.speechSynthesis.speak(speech);
        setTimeout(onLoginSuccess, 2000);
      } else {
        handleError(data.message || "Login Failed");
      }
    } catch (error) {
      setIsLoading(false);
      handleError("Connection Error");
    }
  };

  return (
    <div className={`min-h-screen flex items-center justify-center ${isThemeLight ? 'bg-gray-100' : 'bg-[#050505]'} font-rajdhani overflow-hidden p-4`}>
      <div className={`relative w-[360px] p-10 border border-accent/30 ${isThemeLight ? 'bg-white' : 'bg-[#0b0b0b]'} rounded-[20px] shadow-[0_0_30px_rgba(0,255,170,0.15)] z-10`}>
        <button className="absolute top-4 right-4 p-2 bg-accent text-black rounded-lg text-xs font-bold" onClick={toggleTheme}>THEME</button>
        
        <h2 className="text-center text-accent text-[32px] font-bold mb-5 tracking-wider">DEVLOPER AMESH</h2>
        
        <form id="loginForm" onSubmit={handleLogin}>
          <div className="mb-5">
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username" 
              className="w-full p-4 mb-4 rounded-xl bg-[#111] text-accent border border-accent/20 outline-none font-share-tech"
              required
            />
            <input 
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password" 
              className="w-full p-4 mb-4 rounded-xl bg-[#111] text-accent border border-accent/20 outline-none font-share-tech"
              required
            />
          </div>
          
          <div className="mb-5">
            <button type="button" className="w-full p-4 rounded-xl bg-[#111] text-accent border border-accent/30 font-bold transition duration-300 hover:bg-accent hover:text-black" onClick={() => setShowLicense(!showLicense)}>
              ⮕ SWIPE TO OPEN LICENSE
            </button>
          </div>

          {showLicense && (
            <div className="animate-fade transition-all duration-400">
              <div className="mb-4">
                <input 
                  type="text" 
                  value={licenseKey}
                  onChange={(e) => setLicenseKey(e.target.value)}
                  placeholder="Enter License Key" 
                  className="w-full p-4 rounded-xl bg-[#111] text-accent border border-accent/20 outline-none font-share-tech"
                />
              </div>
              <button type="button" className="w-full p-4 rounded-xl bg-accent text-black font-bold text-lg hover:scale-105 transition-transform" onClick={activateLicense}>
                ACTIVATE LICENSE
              </button>
              <br />
            </div>
          )}

          <div className="flex items-center gap-2 text-gray-400 mb-5 text-sm">
            <input type="checkbox" id="remember" className="accent-accent" />
            <label htmlFor="remember">Remember Me</label>
          </div>

          <button 
            type="submit" 
            className="w-full p-4 rounded-xl bg-accent text-black font-bold text-lg hover:scale-105 transition-transform flex justify-center items-center gap-2"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                CHECKING...
                <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
              </>
            ) : 'LOGIN'}
          </button>
        </form>
        
        <div className={`mt-4 text-center text-sm ${success ? 'text-[#00ff88]' : 'text-red-500'}`} style={{display: error || success ? 'block' : 'none'}}>
          {error || success}
        </div>

        <div className="mt-5 text-center text-gray-600 text-[12px]">
          Secure Authentication Panel
        </div>
      </div>
    </div>
  );
};
