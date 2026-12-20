/* Fungal Roots: loader label in the chosen language, and its start time */
(function(){var l='en';try{l=new URLSearchParams(location.search).get('lang')||localStorage.getItem('fr-lang')||'en'}catch(e){}var t={si:'සිතියම සූදානම් කරනවා',ta:'வரைபடத்தைத் தயார் செய்கிறோம்'}[l];if(t){var e=document.getElementById('ldSub');e.textContent=t;e.lang=l}window.FR_LOADER_T=Date.now()})();
