// Curated "what happened in the world" events, keyed by year. Kept compact but
// evocative so any era in the sample tree shows meaningful context.
export const worldEvents = {
  1899: ['The Second Boer War begins', 'Aspirin is first marketed'],
  1901: ['Queen Victoria dies', 'Marconi sends the first transatlantic radio signal'],
  1903: ['The Wright brothers fly at Kitty Hawk', 'The first Tour de France is held'],
  1904: ['Construction of the Panama Canal begins', 'New York City subway opens'],
  1912: ['The RMS Titanic sinks', 'New Mexico and Arizona become US states'],
  1914: ['World War I begins', 'Panama Canal opens to traffic'],
  1918: ['World War I ends', 'The influenza pandemic sweeps the globe'],
  1920: ['US women win the right to vote', 'Prohibition begins in the United States'],
  1921: ['The Emergency Quota Act limits US immigration', 'Insulin is discovered'],
  1924: ['The Immigration Act tightens US quotas', 'First Winter Olympics held'],
  1926: ['NBC radio network launches', 'Television is first demonstrated'],
  1927: ['Lindbergh flies solo across the Atlantic', 'The first "talkie" film premieres'],
  1929: ['The Wall Street Crash begins the Great Depression', 'The Museum of Modern Art opens'],
  1931: ['The Empire State Building opens', 'The Star-Spangled Banner becomes the US anthem'],
  1935: ['Social Security is established in the US', 'Nylon is invented'],
  1938: ['The ballpoint pen is patented', 'Kristallnacht in Germany'],
  1939: ['World War II begins', 'The New York World’s Fair opens'],
  1945: ['World War II ends', 'The United Nations is founded'],
  1951: ['Color television is introduced in the US', 'The first commercial computer is delivered'],
  1955: ['Rosa Parks sparks the Montgomery bus boycott', 'Disneyland opens'],
  1956: ['The US Interstate Highway System is authorized', 'The first transatlantic phone cable opens'],
  1957: ['Sputnik launches the Space Age', 'The Civil Rights Act of 1957 is passed'],
  1958: ['NASA is founded', 'The microchip is invented'],
  1963: ['March on Washington; "I Have a Dream"', 'President Kennedy is assassinated'],
  1969: ['Apollo 11 lands on the Moon', 'The first message is sent on ARPANET'],
  1976: ['The US celebrates its bicentennial', 'Apple Computer is founded'],
  1978: ['The first cellular phone network is tested', 'Space Invaders launches the arcade era'],
  1979: ['The Walkman goes on sale', 'The first commercial cellular network opens in Tokyo'],
  1980: ['CNN launches 24-hour news', 'Pac-Man is released'],
  1982: ['The internet’s TCP/IP is standardized', 'The compact disc is introduced'],
  1984: ['The Apple Macintosh is introduced', 'DNA fingerprinting is developed'],
  1985: ['The first .com domain is registered', 'Live Aid raises funds worldwide'],
  1988: ['The first transatlantic fiber-optic cable opens', 'The Morris worm hits the early internet'],
  1989: ['The Berlin Wall falls', 'The World Wide Web is proposed'],
  1990: ['The Hubble Space Telescope launches', 'Germany reunifies'],
  1991: ['The World Wide Web opens to the public', 'The Soviet Union dissolves'],
  1995: ['The web goes mainstream; Amazon and eBay launch', 'DVD format is announced'],
};

// Events for a single year (or nearest known within +/- window).
export function eventsForYear(year, window = 1) {
  if (!year) return [];
  for (let d = 0; d <= window; d++) {
    if (worldEvents[year + d]) return { year: year + d, events: worldEvents[year + d] };
    if (worldEvents[year - d]) return { year: year - d, events: worldEvents[year - d] };
  }
  return null;
}

// Sorted [{year, events}] entries within an inclusive range.
export function eventsInRange(from, to) {
  const out = [];
  for (const y of Object.keys(worldEvents).map(Number).sort((a, b) => a - b)) {
    if (y >= from && y <= to) out.push({ year: y, events: worldEvents[y] });
  }
  return out;
}
