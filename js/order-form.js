/* ============================================================
   WanaGebya order form  (window.WanaOrder.open(items))
   items = [{ product: <row from products>, qty: 1 }, ...]
   Used by the product detail view (1 item) and the wishlist page (many items).
   Each item is saved as one row in marketplace_orders (the seller of that item
   sees it in My Items -> Orders), then the order is sent to the seller on WhatsApp.
   ============================================================ */
(function () {
    'use strict';

    function esc(str) {
        return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function money(n) {
        return 'Br' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    function intlPhone(raw) {
        const d = String(raw || '').replace(/\D/g, '');
        if (!d) return '';
        return d.startsWith('0') ? '251' + d.substring(1) : d;
    }
    function priceOf(p) { return Number(p.price) > 0 ? Number(p.price) : null; }
    function loadSaved() {
        try { return JSON.parse(localStorage.getItem('wana_order_info') || '{}') || {}; } catch (e) { return {}; }
    }
    function saveInfo(o) { try { localStorage.setItem('wana_order_info', JSON.stringify(o)); } catch (e) {} }
    function uuid() {
        if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
        });
    }

    function injectStyles() {
        if (document.getElementById('order-overlay-styles')) return;
        const st = document.createElement('style');
        st.id = 'order-overlay-styles';
        st.textContent = `
        #orderOverlay{position:fixed;inset:0;z-index:100050;background:rgba(15,15,15,.55);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;-webkit-overflow-scrolling:touch}
        #orderOverlay .ord-sheet{background:#fff;color:#1a1a1a;width:100%;max-width:560px;max-height:calc(100vh - 32px);overflow-y:auto;border-radius:14px;padding:22px 22px 20px;position:relative;font-family:'Poppins','Noto Sans Ethiopic',Arial,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.35)}
        #orderOverlay .ord-x{position:absolute;top:14px;right:14px;width:34px;height:34px;border:none;background:transparent;font-size:1.7rem;line-height:1;color:#333;cursor:pointer;border-radius:50%}
        #orderOverlay .ord-x:hover{background:#f1f1f1}
        #orderOverlay h2{margin:0 36px 4px 0;font-size:1.15rem;font-weight:700;line-height:1.35}
        #orderOverlay .ord-sub{margin:0 0 14px;font-size:.84rem;color:#555;line-height:1.5}
        #orderOverlay .ord-items{border-top:1px solid #e5e5e5;border-bottom:1px solid #e5e5e5;margin-bottom:14px;max-height:34vh;overflow-y:auto}
        #orderOverlay .ord-item{display:flex;gap:12px;align-items:center;padding:12px 0}
        #orderOverlay .ord-item + .ord-item{border-top:1px solid #f0f0f0}
        #orderOverlay .ord-thumb{position:relative;flex:0 0 auto;width:64px;height:64px}
        #orderOverlay .ord-thumb img{width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid #e5e5e5;background:#f4f4f4}
        #orderOverlay .ord-thumb b{position:absolute;top:-7px;right:-7px;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:#666;color:#fff;font-size:.72rem;display:flex;align-items:center;justify-content:center}
        #orderOverlay .ord-info{flex:1;min-width:0}
        #orderOverlay .ord-info strong{display:block;font-size:.92rem;line-height:1.3;overflow-wrap:anywhere}
        #orderOverlay .ord-info small{display:block;color:#777;font-size:.78rem;margin-top:2px}
        #orderOverlay .ord-price{font-weight:700;font-size:.95rem;white-space:nowrap}
        #orderOverlay .ord-qty{display:inline-flex;align-items:center;margin-top:6px;border:1px solid #d6d6d6;border-radius:8px;overflow:hidden}
        #orderOverlay .ord-qty button{width:32px;height:30px;border:none;background:#fff;font-size:1.05rem;cursor:pointer}
        #orderOverlay .ord-qty button:hover{background:#f1f1f1}
        #orderOverlay .ord-qty span{min-width:30px;text-align:center;font-weight:700;font-size:.88rem}
        #orderOverlay .ord-total{border:1px solid #e0e0e0;border-radius:8px;padding:12px 14px;margin-bottom:16px}
        #orderOverlay .ord-total div{display:flex;justify-content:space-between;align-items:baseline;font-size:.9rem}
        #orderOverlay .ord-total .grand{margin-top:8px;padding-top:8px;border-top:1px solid #e8e8e8;font-weight:700;font-size:1.05rem}
        #orderOverlay .ord-row{display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:center;margin-bottom:12px}
        #orderOverlay .ord-row label{font-weight:700;font-size:.86rem;line-height:1.3}
        #orderOverlay .ord-row label i{color:#d93025;font-style:normal;margin-left:2px}
        #orderOverlay .ord-row input{width:100%;box-sizing:border-box;padding:12px 12px;border:1px solid #d3d3d3;border-radius:8px;font:400 .92rem 'Poppins','Noto Sans Ethiopic',Arial,sans-serif;background:#fff;min-width:0}
        #orderOverlay .ord-row input:focus{outline:2px solid #922b27;outline-offset:0;border-color:#922b27}
        #orderOverlay .ord-row input.bad{border-color:#d93025;background:#fff6f5}
        #orderOverlay .ord-note{background:#f2ece4;border-left:4px solid #b5352f;border-radius:6px;padding:12px 14px;margin:4px 0 16px;font-size:.82rem;line-height:1.6}
        #orderOverlay .ord-err{display:none;background:#fff0ef;border:1px solid #f1b9b5;color:#a3201a;border-radius:8px;padding:10px 12px;margin-bottom:12px;font-size:.84rem}
        #orderOverlay .ord-go{width:100%;border:none;border-radius:8px;background:#161616;color:#fff;padding:14px 12px;cursor:pointer;font-family:'Poppins','Noto Sans Ethiopic',Arial,sans-serif;line-height:1.45}
        #orderOverlay .ord-go b{display:block;font-size:.98rem}
        #orderOverlay .ord-go small{display:block;opacity:.85;font-size:.8rem}
        #orderOverlay .ord-go:disabled{opacity:.6;cursor:wait}
        #orderOverlay .ord-done{text-align:center;padding:10px 4px 4px}
        #orderOverlay .ord-done .tick{width:64px;height:64px;border-radius:50%;background:#e7f8ee;color:#1fa95a;font-size:1.9rem;display:flex;align-items:center;justify-content:center;margin:6px auto 12px}
        #orderOverlay .ord-done h2{margin:0 0 6px}
        #orderOverlay .ord-ref{display:inline-block;margin:6px 0 12px;padding:4px 12px;background:#f1f1f1;border-radius:20px;font-weight:700;font-size:.84rem;letter-spacing:.04em}
        #orderOverlay .ord-wa{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;box-sizing:border-box;padding:13px;border-radius:8px;background:#25d366;color:#fff;font-weight:700;text-decoration:none;margin-bottom:8px;font-size:.9rem;text-align:center}
        #orderOverlay .ord-ghost{width:100%;padding:12px;border-radius:8px;border:1.5px solid #ddd;background:#fff;font-weight:600;cursor:pointer;font-family:inherit}
        @media (max-width:520px){
          #orderOverlay{padding:0;align-items:flex-end}
          #orderOverlay .ord-sheet{max-width:none;max-height:94vh;border-radius:16px 16px 0 0;padding:20px 16px 18px}
          #orderOverlay .ord-row{grid-template-columns:1fr;gap:5px}
        }`;
        document.head.appendChild(st);
    }

    function close() {
        const o = document.getElementById('orderOverlay');
        if (o) o.remove();
        document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    function open(items) {
        items = (items || []).filter(function (i) { return i && i.product && i.product.stock_status !== 'out_of_stock'; })
            .map(function (i) {
                const max = Math.max(1, Math.min(10, parseInt(i.product.quantity, 10) || 10));
                return { product: i.product, qty: Math.min(max, Math.max(1, i.qty || 1)), max: max };
            });
        if (!items.length) { alert('These items are out of stock.'); return; }
        injectStyles();
        close();

        const saved = loadSaved();
        const ov = document.createElement('div');
        ov.id = 'orderOverlay';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-labelledby', 'ordTitle');

        const itemsHTML = items.map(function (it, idx) {
            const p = it.product, pr = priceOf(p);
            return '<div class="ord-item" data-i="' + idx + '">' +
                '<div class="ord-thumb"><img src="' + esc(p.image || '') + '" alt="" onerror="this.style.visibility=\'hidden\'"><b>' + it.qty + '</b></div>' +
                '<div class="ord-info"><strong>' + esc(p.name) + '</strong><small>' + esc(p.subcategory || p.category || '') + '</small>' +
                '<div class="ord-qty" aria-label="Quantity"><button type="button" data-q="-1" aria-label="Less">−</button><span>' + it.qty + '</span><button type="button" data-q="1" aria-label="More">+</button></div></div>' +
                '<div class="ord-price">' + (pr ? money(pr) : 'Negotiable') + '</div></div>';
        }).join('');

        ov.innerHTML =
          '<div class="ord-sheet">' +
            '<button type="button" class="ord-x" aria-label="Close" data-close>&times;</button>' +
            '<div id="ordForm">' +
              '<h2 id="ordTitle">ትዕዛዝዎን ይላኩልን <span style="font-weight:500;color:#666;font-size:.9rem;display:block">Send your order</span></h2>' +
              '<p class="ord-sub">መረጃዎን ይሙሉ፤ ሻጩ ትዕዛዝዎን ለማረጋገጥ ይደውልልዎታል። <br>Fill in your details and the seller will call you to confirm.</p>' +
              '<div class="ord-items">' + itemsHTML + '</div>' +
              '<div class="ord-total"><div><span>Subtotal</span><span id="ordSub"></span></div><div class="grand"><span>Total</span><span id="ordTot"></span></div></div>' +
              '<div class="ord-row"><label for="ordName">ስም/Name<i>*</i></label><input id="ordName" type="text" maxlength="100" autocomplete="name" placeholder="ስም/Name" value="' + esc(saved.name) + '"></div>' +
              '<div class="ord-row"><label for="ordPhone">ስልክ/Phone<i>*</i></label><input id="ordPhone" type="tel" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="ሊደወልልዎት የሚችል ቁጥር" value="' + esc(saved.phone) + '"></div>' +
              '<div class="ord-row"><label for="ordCity">ከተማ/City<i>*</i></label><input id="ordCity" type="text" maxlength="100" autocomplete="address-level2" placeholder="ለምሳሌ፦ አዲስ አበባ / አዳማ" value="' + esc(saved.city) + '"></div>' +
              '<div class="ord-row"><label for="ordAddr">ሰፈር / አቅራቢያ ያለ ታዋቂ ቦታ<i>*</i></label><input id="ordAddr" type="text" maxlength="300" autocomplete="street-address" placeholder="ለምሳሌ፦ ቦሌ፣ ከመድኃኒዓለም አጠገብ" value="' + esc(saved.address) + '"></div>' +
              '<div class="ord-note">ሻጩ ትዕዛዝዎን ለማረጋገጥ ይደውልልዎታል። እቃውን ሳያዩ ክፍያ አይፈጽሙ።<br><span style="color:#666">The seller will contact you to confirm. Don\'t pay before you have seen the item.</span></div>' +
              '<div class="ord-err" id="ordErr" role="alert"></div>' +
              '<button type="button" class="ord-go" id="ordGo"><b>ትዕዛዝን ላክ / Send order</b><small>ሻጩ ለማረጋገጥ ይደውልልዎታል</small></button>' +
            '</div>' +
          '</div>';
        document.body.appendChild(ov);
        document.addEventListener('keydown', onKey);

        const $ = function (id) { return ov.querySelector('#' + id); };
        const err = function (msg) { const e = $('ordErr'); e.textContent = msg; e.style.display = msg ? 'block' : 'none'; };
        const goHTML = '<b>ትዕዛዝን ላክ / Send order</b><small>ሻጩ ለማረጋገጥ ይደውልልዎታል</small>';

        function totals() {
            let sum = 0, unpriced = 0;
            items.forEach(function (it) { const pr = priceOf(it.product); if (pr) sum += pr * it.qty; else unpriced++; });
            let text;
            if (!sum) text = 'Seller will confirm';
            else text = money(sum) + (unpriced ? ' + negotiable' : '');
            $('ordSub').textContent = sum ? money(sum) : '—';
            $('ordTot').textContent = text;
            return sum;
        }
        totals();

        ov.addEventListener('click', function (e) {
            if (e.target === ov || (e.target.hasAttribute && e.target.hasAttribute('data-close'))) { close(); return; }
            const q = e.target.getAttribute && e.target.getAttribute('data-q');
            if (q) {
                const row = e.target.closest('.ord-item'); const it = items[+row.getAttribute('data-i')];
                it.qty = Math.min(it.max, Math.max(1, it.qty + parseInt(q, 10)));
                row.querySelector('.ord-qty span').textContent = it.qty;
                row.querySelector('.ord-thumb b').textContent = it.qty;
                totals();
            }
        });
        ov.addEventListener('input', function (e) {
            if (e.target.classList) e.target.classList.remove('bad');
            const x = $('ordErr'); if (x) x.style.display = 'none';
        });
        setTimeout(function () { const f = $('ordName'); if (f && !f.value) f.focus(); }, 60);

        $('ordGo').addEventListener('click', async function () {
            err('');
            const vals = { name: $('ordName').value.trim(), phone: $('ordPhone').value.trim(), city: $('ordCity').value.trim(), address: $('ordAddr').value.trim() };
            const ids = { name: 'ordName', phone: 'ordPhone', city: 'ordCity', address: 'ordAddr' };
            Object.keys(ids).forEach(function (k) { $(ids[k]).classList.remove('bad'); });
            const digits = vals.phone.replace(/\D/g, '');
            let bad = null;
            if (vals.name.length < 2) bad = 'name';
            else if (digits.length < 9 || digits.length > 15) bad = 'phone';
            else if (vals.city.length < 2) bad = 'city';
            else if (vals.address.length < 2) bad = 'address';
            if (bad) {
                $(ids[bad]).classList.add('bad'); $(ids[bad]).focus();
                err(bad === 'phone' ? 'Please enter a phone number the seller can call (9–15 digits). / ትክክለኛ ስልክ ቁጥር ያስገቡ።' : 'Please fill in all fields marked *. / እባክዎ ሁሉንም ኮከብ (*) ያላቸውን ቦታዎች ይሙሉ።');
                return;
            }

            const go = $('ordGo'); go.disabled = true;
            go.innerHTML = '<b><i class="fas fa-circle-notch fa-spin"></i> Sending…</b>';
            saveInfo(vals);

            // One WhatsApp message per seller (items of the same seller go together)
            const groups = {};
            items.forEach(function (it) {
                const ph = intlPhone(it.product.seller_phone);
                const key = ph || 'none';
                (groups[key] = groups[key] || { phone: ph, items: [] }).items.push(it);
            });
            const waGroups = Object.keys(groups).filter(function (k) { return k !== 'none'; }).map(function (k) { return groups[k]; });

            // With a single seller, open the WhatsApp tab inside the tap so phone browsers do not block it
            let waWin = null;
            if (waGroups.length === 1) { try { waWin = window.open('', '_blank'); } catch (e) { waWin = null; } }

            const batchId = uuid();
            const rows = items.map(function (it, i) {
                return { id: i === 0 ? batchId : uuid(), product_id: it.product.id, quantity: it.qty,
                         buyer_name: vals.name, buyer_phone: vals.phone, city: vals.city, address: vals.address };
            });
            let wasSaved = true, msg = '';
            try {
                const res = await _supabase.from('marketplace_orders').insert(rows);
                if (res.error) throw res.error;
            } catch (e) {
                // P0001 = our own friendly validation message (stock, too many orders, bad field): show it and stop
                if (e && e.code === 'P0001') msg = e.message;
                else { wasSaved = false; console.warn('Order not saved:', e); }
            }
            if (msg) {
                if (waWin) try { waWin.close(); } catch (e) {}
                err(msg); go.disabled = false; go.innerHTML = goHTML;
                return;
            }
            if (!wasSaved && !waGroups.length) {
                err('Could not send your order. Please try again, or call the seller. / ትዕዛዙ አልተላከም፤ እባክዎ እንደገና ይሞክሩ ወይም ሻጩን ይደውሉ።');
                go.disabled = false; go.innerHTML = goHTML;
                return;
            }

            const ref = batchId.slice(0, 8).toUpperCase();
            const base = location.href.split('?')[0].split('#')[0].replace(/[^/]*$/, '');
            const links = waGroups.map(function (g) {
                const lines = ['New order from WanaGebya' + (wasSaved ? ' (#' + ref + ')' : '')];
                let sum = 0, unpriced = false;
                g.items.forEach(function (it) {
                    const pr = priceOf(it.product);
                    lines.push('• ' + it.product.name + ' × ' + it.qty + (pr ? ' — ' + (pr * it.qty).toLocaleString() + ' ETB' : ' — price negotiable'));
                    if (pr) sum += pr * it.qty; else unpriced = true;
                    lines.push('  ' + base + 'product.html?id=' + it.product.id);
                });
                if (sum) lines.push('Total: ' + sum.toLocaleString() + ' ETB' + (unpriced ? ' + negotiable items' : ''));
                lines.push('Name: ' + vals.name, 'Phone: ' + vals.phone, 'City: ' + vals.city, 'Address: ' + vals.address);
                return { url: 'https://wa.me/' + g.phone + '?text=' + encodeURIComponent(lines.join('\n')), names: g.items.map(function (it) { return it.product.name; }) };
            });
            if (waWin && links.length === 1) { try { waWin.location.href = links[0].url; } catch (e) { waWin = null; } }

            let waHTML = '';
            links.forEach(function (l, i) {
                const label = links.length === 1
                    ? (waWin ? 'Send again on WhatsApp' : 'Send to seller on WhatsApp')
                    : 'WhatsApp seller ' + (i + 1) + ': ' + esc(l.names[0]) + (l.names.length > 1 ? ' +' + (l.names.length - 1) : '');
                waHTML += '<a class="ord-wa" href="' + esc(l.url) + '" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> ' + label + '</a>';
            });
            $('ordForm').innerHTML =
              '<div class="ord-done"><div class="tick"><i class="fas fa-check"></i></div>' +
              '<h2>' + (wasSaved ? 'ትዕዛዝዎ ተልኳል! <span style="display:block;font-weight:500;color:#666;font-size:.9rem">Your order was sent</span>' : 'Almost done') + '</h2>' +
              (wasSaved ? '<div class="ord-ref">#' + ref + '</div>' : '') +
              '<p class="ord-sub">' + (wasSaved
                    ? 'ሻጩ ትዕዛዝዎን ለማረጋገጥ ይደውልልዎታል።<br>The seller will call you to confirm your order.'
                    : 'We could not save the order on the site, so please send it to the seller on WhatsApp below.') +
              (links.length > 1 ? '<br>Your items are from ' + links.length + ' sellers. Tap each button to message them.' : '') + '</p>' +
              waHTML + '<button type="button" class="ord-ghost" data-close>Continue shopping</button></div>';
        });
    }

    window.WanaOrder = { open: open, close: close };
})();
