const b = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150"><rect width="150" height="150" fill="#f44336"/><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="64" font-weight="bold">AA</text></svg>');
console.log('data:image/svg+xml;base64,' + b.toString('base64'));
