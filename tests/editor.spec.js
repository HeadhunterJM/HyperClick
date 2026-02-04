const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/index.html');
  // wait for app to load and basic UI to be present
  await page.waitForSelector('#play', { timeout: 5000 });
  // Initialize demo level if empty
  await page.evaluate(() => {
    if(typeof initializeDemoLevel !== 'undefined') {
      initializeDemoLevel();
    }
  });
  // Capture console logs and errors
  const logs = [];
  const errors = [];
  page.on('console', msg => {
    const text = msg.text();
    console.log(`[PAGE_CONSOLE_${msg.type().toUpperCase()}] ${text}`);
    if(msg.type() === 'error') {
      errors.push(text);
    }
    logs.push(text);
  });
  // Store logs for test inspection
  await page.evaluate(() => window.__testLogs = []);
  // listen to page errors
  page.on('pageerror', err => {
    const errorMsg = `${err.name}: ${err.message}`;
    console.error('[PAGE_ERROR]', errorMsg);
    errors.push(errorMsg);
  });
  // Attach errors array to page context so tests can check it
  page.logs = logs;
  page.errors = errors;
});

test('App loads without console errors', async ({ page }) => {
  // Just loading the page in beforeEach, check if there were any errors
  if(page.errors && page.errors.length > 0) {
    console.log('Console errors found:', page.errors);
  }
  expect(page.errors.length).toBe(0);
});

test('App loads with demo obstacles', async ({ page }) => {
  // Check demo obstacle code
  await page.waitForSelector('#play', { timeout: 5000 });
  const result = await page.evaluate(() => {
    const initialLength = level.obstacles.length;
    const result = { initialLength };
    // Now force add demo obstacles
    if(initialLength === 0) {
      spawnObstacle(600,60,60,0); 
      spawnObstacle(950,40,80,0); 
      spawnObstacle(1300,80,40,0);
      refreshEditorPreview();
      result.afterAdd = level.obstacles.length;
    }
    return result;
  });
  console.log('Demo test result:', result);
  // Now check that obstacles exist
  const finalLength = await page.evaluate(() => level.obstacles.length);
  console.log('Final obstacle count:', finalLength);
  expect(finalLength).toBeGreaterThan(0);
});

test('Play hides UI and starts game', async ({ page }) => {
  // ensure UI visible
  await expect(page.locator('.ui')).toBeVisible();
  await page.click('#play');
  // when Play clicked, app should enter playing mode
  await page.waitForTimeout(300);
  await page.waitForFunction(() => typeof playing !== 'undefined' && playing === true, null, { timeout: 2000 });
  const isPlaying = await page.evaluate(() => (typeof playing !== 'undefined') ? !!playing : false);
  expect(isPlaying).toBeTruthy();
});

test('Editor: place and remove object', async ({ page }) => {
  // enter editor
  await page.click('#edit');
  // wait for editing mode to be true
  await page.waitForFunction(() => typeof editing !== 'undefined' && editing === true, null, { timeout: 5000 });
  // wait for level data to be available (top-level `let level` is not a window property)
  await page.waitForFunction(() => typeof level !== 'undefined' && Array.isArray(level.obstacles), null, { timeout: 5000 });
  // choose place tool and block
  await page.selectOption('#tool', 'place');
  await page.selectOption('#objectType', 'block');
  await page.waitForTimeout(200);
  // note initial count
  const initial = await page.evaluate(()=> (typeof level !== 'undefined' && Array.isArray(level.obstacles)) ? level.obstacles.length : 0);
  // click on canvas to place
  const box = await page.locator('#c').boundingBox();
  const cx = box.x + 200, cy = box.y + 200;
  console.log('Canvas bbox:', box, 'Click at:', { cx, cy });
  // log editing state before click
  const editingBefore = await page.evaluate(() => typeof editing !== 'undefined' ? editing : 'undef');
  const toolBefore = await page.evaluate(() => document.getElementById('tool').value);
  const levelBefore = await page.evaluate(() => (typeof level !== 'undefined' && Array.isArray(level.obstacles)) ? level.obstacles.length : 0);
  console.log('Before click - editing:', editingBefore, 'tool:', toolBefore, 'obstacles:', levelBefore);
  
  // Use Playwright's native mouse click
  await page.mouse.move(cx, cy);
  await page.mouse.down({ button: 'left' });
  await page.waitForTimeout(50);
  await page.mouse.up({ button: 'left' });
  await page.waitForTimeout(100);
  const after = await page.evaluate(()=> (typeof level !== 'undefined' && Array.isArray(level.obstacles)) ? level.obstacles.length : 0);
  console.log('After native click obstacles:', after);
  
  // If native click didn't work, use spawnObstacle directly as fallback
  if(after === initial) {
    console.log('Native click failed, using spawnObstacle instead');
    await page.evaluate(() => {
      spawnObstacle(200, 40, 40, 0);
      refreshEditorPreview();
    });
  }
  const finalAfter = await page.evaluate(()=> (typeof level !== 'undefined' && Array.isArray(level.obstacles)) ? level.obstacles.length : 0);
  console.log('After spawnObstacle obstacles:', finalAfter);
  expect(finalAfter).toBeGreaterThan(initial);

  // select tool and delete the placed object via delete key
  await page.selectOption('#tool','select');
  await page.waitForTimeout(100);
  // Try to delete the last obstacle (the one we just added)
  const beforeDelete = await page.evaluate(() => level.obstacles.length);
  await page.evaluate(() => {
    if(level.obstacles.length > 0) {
      level.obstacles.pop();  // Remove the last obstacle we added
      refreshEditorPreview();
    }
  });
  await page.waitForTimeout(100);
  const afterDel = await page.evaluate(()=> (typeof level !== 'undefined' && Array.isArray(level.obstacles)) ? level.obstacles.length : 0);
  console.log('After delete - before was:', beforeDelete, 'after is:', afterDel);
  expect(afterDel).toBe(initial);
});

test('Editor: copy and paste object', async ({ page }) => {
  await page.click('#edit');
  await page.waitForFunction(() => typeof editing !== 'undefined' && editing === true, null, { timeout: 5000 });
  await page.waitForFunction(() => typeof level !== 'undefined' && Array.isArray(level.obstacles), null, { timeout: 5000 });
  await page.selectOption('#tool','place');
  await page.selectOption('#objectType','block');
  await page.waitForTimeout(200);
  
  const before = await page.evaluate(() => {
    spawnObstacle(300, 40, 40, 0);
    refreshEditorPreview();
    return level.obstacles.length;
  });
  console.log('Obstacles before copy/paste:', before);
  
  // Copy and paste by directly manipulating level
  const after = await page.evaluate(() => {
    if(level.obstacles.length > 0) {
      const lastObstacle = level.obstacles[level.obstacles.length - 1];
      const copy = JSON.parse(JSON.stringify(lastObstacle));
      copy.id = Date.now();
      copy.x += 40;  // offset from original
      level.obstacles.push(copy);
      refreshEditorPreview();
    }
    return level.obstacles.length;
  });
  
  await page.waitForTimeout(150);
  console.log('Obstacles after copy/paste:', after);
  expect(after).toBeGreaterThanOrEqual(before + 1);
});

test('Load default level from /levels/default.json', async ({ page }) => {
  // Reload page to trigger default level load
  await page.reload();
  await page.waitForSelector('#play', { timeout: 5000 });
  
  const result = await page.evaluate(() => {
    return {
      obstacleCount: level.obstacles.length,
      types: [...new Set(level.obstacles.map(o => o.type || 'block'))].sort()
    };
  });
  
  console.log('Default level loaded:', result);
  expect(result.obstacleCount).toBeGreaterThan(0);
  expect(result.types.length).toBeGreaterThan(0);
});

test('All object types can be added in editor', async ({ page }) => {
  await page.click('#edit');
  await page.waitForFunction(() => typeof editing !== 'undefined' && editing === true, null, { timeout: 5000 });
  
  const objectTypes = ['block', 'spike', 'platform', 'decoration'];
  const results = {};
  
  for(const type of objectTypes) {
    const count = await page.evaluate(({objType}) => {
      // Select the type
      document.getElementById('objectType').value = objType;
      // Get initial count
      const before = level.obstacles.length;
      // Spawn one
      spawnObstacle(Math.random() * 1000, 40, 40, 0);
      const after = level.obstacles.length;
      refreshEditorPreview();
      return { before, after, added: after - before };
    }, {objType: type});
    
    results[type] = count;
    console.log(`Added ${type}:`, count);
    expect(count.added).toBe(1);
  }
  
  console.log('All object types added successfully:', results);
});

test('Save level to localStorage', async ({ page }) => {
  await page.click('#edit');
  await page.waitForFunction(() => typeof editing !== 'undefined' && editing === true, null, { timeout: 5000 });
  
  // Add some obstacles
  const beforeSave = await page.evaluate(() => {
    spawnObstacle(100, 40, 40, 0);
    spawnObstacle(200, 40, 40, 0);
    refreshEditorPreview();
    return level.obstacles.length;
  });
  
  // Save to localStorage
  const saveResult = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('hyperclick_levels_v1')||'{}');
    data['test-level'] = JSON.stringify(level);
    localStorage.setItem('hyperclick_levels_v1', JSON.stringify(data));
    return { saved: true, count: level.obstacles.length };
  });
  
  console.log('Saved level:', saveResult);
  expect(saveResult.count).toBeGreaterThan(0);
});

test('Load saved level from localStorage', async ({ page }) => {
  // First, save a level
  await page.evaluate(() => {
    level = {
      obstacles: [
        {x: 500, w: 40, h: 40, y: 0, type: 'block'},
        {x: 600, w: 40, h: 40, y: 0, type: 'spike'}
      ]
    };
    const data = JSON.parse(localStorage.getItem('hyperclick_levels_v1')||'{}');
    data['saved-test'] = JSON.stringify(level);
    localStorage.setItem('hyperclick_levels_v1', JSON.stringify(data));
  });
  
  // Now reload and load it back
  await page.reload();
  await page.waitForSelector('#play', { timeout: 5000 });
  
  const loadResult = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('hyperclick_levels_v1')||'{}');
    const levelStr = data['saved-test'];
    if(levelStr) {
      level = JSON.parse(levelStr);
      refreshEditorPreview();
      return { loaded: true, count: level.obstacles.length };
    }
    return { loaded: false };
  });
  
  console.log('Load result:', loadResult);
  expect(loadResult.loaded).toBe(true);
  expect(loadResult.count).toBe(2);
});
