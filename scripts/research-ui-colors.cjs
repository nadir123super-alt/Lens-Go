// Public documentation only. No credentials or local configuration are read.
const sources = [
 'https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale',
 'https://www.radix-ui.com/colors/docs/palette-composition/composing-a-color-palette',
 'https://linear.app/now/how-we-redesigned-the-linear-ui',
];
(async () => {
 for (const url of sources) {
  try {
   const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
   const html = await response.text();
   const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
   console.log(`SOURCE ${url}\nHTTP ${response.status}\n${text.slice(0, 32000)}\n`);
  } catch (error) { console.log(`FAILED ${url}: ${error.message}`); }
 }
})();
