/* WanaGebya – full Amharic layer for the marketplace.
 *
 * When localStorage "wg_lang" is "am", every English label, button, placeholder,
 * message and alert on the page is shown in Amharic. It also covers text the page
 * builds later (product view, order form, cards, toasts). User content (product
 * names, descriptions, people's names) is never translated unless it is exactly a
 * known label. Switching back to English restores the original text.
 *
 * Public: window.WanaAm = { tr(text), add({English:'አማርኛ'}), refresh(), isAm() }
 */
(function () {
  'use strict';

  var AM = {
    /* ---------- general ---------- */
    'Skip to products': 'ወደ ምርቶች ዝለል',
    'Help': 'እገዛ', 'Admin': 'አስተዳዳሪ', 'Home': 'መነሻ', 'Shop': 'ገበያ', 'Profile': 'መገለጫ',
    'Categories': 'ምድቦች', 'Category': 'ምድብ', 'Subcategory': 'ንዑስ ምድብ', 'All': 'ሁሉም', 'Featured': 'ልዩ',
    'Loading...': 'በመጫን ላይ...', 'Loading…': 'በመጫን ላይ…', 'Please wait…': 'እባክዎ ይጠብቁ…', 'Sending…': 'በመላክ ላይ…', 'Saving…': 'በማስቀመጥ ላይ…',
    'Back': 'ተመለስ', 'Cancel': 'ይቅር', 'Close': 'ዝጋ', 'Save': 'አስቀምጥ', 'Save Changes': 'ለውጦችን አስቀምጥ', 'Done': 'ተጠናቀቀ',
    'Delete': 'ሰርዝ', 'Edit': 'አስተካክል', 'Other': 'ሌላ', 'Select': 'ይምረጡ', 'Search': 'ፈልግ', 'Yes': 'አዎ', 'No': 'አይ',
    'New': 'አዲስ', 'Used': 'ያገለገለ', 'Sold': 'ተሽጧል', 'Verified': 'የተረጋገጠ', 'Community': 'የማህበረሰብ',
    'Call': 'ይደውሉ', 'Message': 'መልዕክት', 'Share': 'አጋራ', 'Copy Link': 'ሊንክ ቅዳ', 'Contact Us': 'ያግኙን', 'Call Now': 'አሁን ይደውሉ',
    'Telegram': 'ቴሌግራም', 'WhatsApp': 'ዋትስአፕ', 'Facebook': 'ፌስቡክ', 'Instagram': 'ኢንስታግራም', 'TikTok': 'ቲክቶክ', 'Email': 'ኢሜይል', 'Phone': 'ስልክ',
    'Wana Dating': 'ዋና ዳቲንግ', '· Wana Dating': '· ዋና ዳቲንግ',
    'ETB': 'ብር', 'Contact for price': 'ዋጋ ለማወቅ ይደውሉ', 'Price negotiable': 'ዋጋ ይደራደራል', '· Price negotiable': '· ዋጋ ይደራደራል',
    'Just now': 'አሁን', 'Unknown Seller': 'ያልታወቀ ሻጭ', 'Private Seller': 'የግል ሻጭ', 'Community Member': 'የማህበረሰብ አባል', 'Community Seller': 'የማህበረሰብ ሻጭ',
    'Verified Seller': 'የተረጋገጠ ሻጭ', 'Verified Merchant': 'የተረጋገጠ ነጋዴ', 'New User': 'አዲስ ተጠቃሚ', 'Member': 'አባል',
    'Error': 'ስህተት', 'Error:': 'ስህተት፦', 'Success': 'ተሳክቷል',

    /* ---------- header / nav / footer ---------- */
    'Sell Item': 'ይሽጡ', 'Sell': 'ይሽጡ', 'My Items': 'እቃዎቼ', 'Items': 'እቃዎች', 'Cart': 'ጋሪ', 'Dating': 'ዳቲንግ',
    'Sign In': 'ይግቡ', 'Sign Out': 'ይውጡ', 'Sign Up': 'ይመዝገቡ', 'Sign In/Register': 'ይግቡ/ ተመዝገብ', 'Welcome Back': 'እንኳን ደህና መጡ',
    'Sign In to WanaGebya': 'ወደ ዋና ገበያ ይግቡ', 'Create My Account': 'መለያ ይክፈቱ', 'Sign out': 'ይውጡ',
    '🆕 Newest First': '🆕 አዲስ መጀመሪያ', '💰 Price: Low to High': '💰 ዋጋ፡ ከዝቅ ወደ ከፍ', '💎 Price: High to Low': '💎 ዋጋ፡ ከከፍ ወደ ዝቅ', '🌍 All Locations': '🌍 ሁሉም ቦታዎች',
    'Search items': 'እቃዎችን ይፈልጉ', 'Sort items': 'እቃዎችን ይደርድሩ', 'Filter by location': 'በአካባቢ ያጣሩ', 'Save item': 'እቃውን ያስቀምጡ', 'Scroll to top': 'ወደ ላይ ተመለስ',
    'Search items, categories, or locations...': 'እቃዎችን፣ ምድቦችን ወይም ቦታዎችን ይፈልጉ...',
    'WanaGebya — buy and sell in Ethiopia': 'ዋና ገበያ — በኢትዮጵያ ይግዙ፤ ይሽጡ',
    'Help WanaGebya Grow By Sharing!': 'በማጋራት ዋና ገበያ እንዲያድግ ያግዙ!',
    '"Do you know anyone looking to buy or sell?" Invite them to WanaGebya.': '"ለመግዛት ወይም ለመሸጥ የሚፈልግ ሰው ያውቃሉ?" ወደ ዋና ገበያ ይጋብዟቸው።',
    'Share on WhatsApp': 'በዋትስአፕ አጋሩ', 'Share on Telegram': 'በቴሌግራም አጋሩ', 'Share on Facebook': 'በፌስቡክ አጋሩ', 'Join Telegram Channel': 'ቴሌግራም ቻናል ይቀላቀሉ',
    'The premium marketplace for electronics, fashion, and furniture in Ethiopia.': 'በኢትዮጵያ ለኤሌክትሮኒክስ፣ ለፋሽን እና ለቤት ዕቃዎች ምርጡ ገበያ።',
    'Ethiopia\'s trusted marketplace': 'የኢትዮጵያ ምርጥ ገበያ', 'WanaGebya Market': 'ዋና ገበያ',
    'Stay updated with our latest electronics and offers!': 'የቅርብ ጊዜ ኤሌክትሮኒክስ እና ቅናሾቻችንን ይከታተሉ!', 'Join Now': 'አሁን ይቀላቀሉ',
    'Become a Sponsor →': 'አጋር ይሁኑ →', 'Featured Partners': 'ልዩ አጋሮች', 'Featured Partner': 'ልዩ አጋር', 'Always On': 'ሁልጊዜ ንቁ', 'Online Now': 'አሁን በመስመር ላይ',
    'View Item': 'እቃውን ይመልከቱ', 'View details': 'ዝርዝር ይመልከቱ', 'View Details': 'ዝርዝር ይመልከቱ', 'Full Details': 'ሙሉ ዝርዝር', 'View & apply': 'ይመልከቱ እና ያመልክቱ',
    'Call / Apply': 'ይደውሉ / ያመልክቱ', 'Related listings': 'ተመሳሳይ ማስታወቂያዎች', 'Related Listings': 'ተመሳሳይ ማስታወቂያዎች',
    'No items found in this category.': 'በዚህ ምድብ ውስጥ ምንም እቃ አልተገኘም።', 'No items found': 'ምንም እቃ አልተገኘም',
    'Contact WanaGebya Support': 'የWanaGebya ድጋፍ ያግኙ', 'Send Message': 'መልዕክት ይላኩ', 'Your Email': 'ኢሜይልዎ', 'Subject': 'ርዕስ', 'How can we help?': 'እንዴት ልንረዳዎ እንችላለን?',
    '👋 Hello! Welcome! Need help with buying or selling?': '👋 ሰላም! እንኳን ደህና መጡ! ለመግዛት ወይም ለመሸጥ እርዳታ ይፈልጋሉ?',
    'Back to Marketplace': 'ወደ ገበያው ተመለስ', 'Continue Shopping': 'ግብይት ይቀጥሉ', 'Continue shopping': 'ግብይት ይቀጥሉ', 'Browse All Items': 'ሁሉንም እቃዎች ይመልከቱ', 'Browse Items': 'እቃዎችን ይመልከቱ',
    'Back to Catalog': 'ወደ ዝርዝር ተመለስ', '← Back to products': '← ወደ ምርቶች ተመለስ', 'Sorry': 'ይቅርታ',

    /* ---------- cities / places ---------- */
    'Addis Ababa': 'አዲስ አበባ', 'Adama (Nazret)': 'አዳማ (ናዝሬት)', 'Adama': 'አዳማ', 'Bahir Dar': 'ባህር ዳር', 'Dire Dawa': 'ድሬ ዳዋ', 'Mekele': 'መቀሌ', 'Mekelle': 'መቀሌ',
    'Shashamane': 'ሻሸመኔ', 'Hawassa': 'ሀዋሳ', 'Bishoftu (Debre Zeit)': 'ቢሾፍቱ (ደብረ ዘይት)', 'Bishoftu': 'ቢሾፍቱ', 'Jigjiga': 'ጅግጅጋ', 'Gondar': 'ጎንደር', 'Dilla': 'ድላ',
    'Jimma': 'ጅማ', 'Dessie': 'ደሴ', 'Harar': 'ሐረር', 'Arba Minch': 'አርባ ምንጭ', 'Nekemte': 'ነቀምት', 'Debre Markos': 'ደብረ ማርቆስ', 'Debre Birhan': 'ደብረ ብርሃን',
    'Sub-City / District': 'ክፍለ ከተማ / ወረዳ', 'Select Sub-City': 'ክፍለ ከተማ ይምረጡ', 'Addis Ketema': 'አዲስ ከተማ', 'Akaki Kality': 'አቃቂ ቃሊቲ', 'Arada': 'አራዳ', 'Bole': 'ቦሌ', 'Gullele': 'ጉለሌ',
    'Kirkos': 'ቂርቆስ', 'Kolfe Keranio': 'ኮልፌ ቀራኒዮ', 'Lideta': 'ልደታ', 'Nifas Silk-Lafto': 'ንፋስ ስልክ ላፍቶ', 'Nifas Silk': 'ንፋስ ስልክ', 'Lemi Kura': 'ለሚ ኩራ', 'Yeka': 'የካ',
    'Area / Sub-City': 'አካባቢ / ክፍለ ከተማ', 'City / Location': 'ከተማ / አካባቢ', 'Select City / Location': 'ከተማ / አካባቢ ይምረጡ', 'Specify City / Location': 'ከተማ / አካባቢ ይጥቀሱ',
    'Location': 'አካባቢ', 'City': 'ከተማ',

    /* ---------- auth & account ---------- */
    'Continue with Google': 'በGoogle ይቀጥሉ', 'Continue with Facebook': 'በፌስቡክ ይቀጥሉ', 'Continue with Telegram': 'በቴሌግራም ይቀጥሉ', 'or continue with': 'ወይም በዚህ ይቀጥሉ',
    'Email Address': 'ኢሜይል አድራሻ', 'Phone Number': 'ስልክ ቁጥር', 'Password': 'የይለፍ ቃል', 'Full Name': 'ሙሉ ስም', 'Short Bio': 'አጭር መግለጫ', '(optional)': '(አማራጭ)',
    'Enter your Ethiopian mobile number, e.g. 0912345678 or 0712345678': 'የኢትዮጵያ ሞባይል ቁጥርዎን ያስገቡ፣ ለምሳሌ 0912345678 ወይም 0712345678',
    'Forgot Password?': 'የይለፍ ቃል ረስተዋል?', 'Forgot your password? Message us on Telegram to reset it.': 'የይለፍ ቃልዎን ረስተዋል? ለማስተካከል በቴሌግራም ይላኩልን።',
    'Don\'t have an account?': 'መለያ የለዎትም?', 'Already have an account?': 'መለያ አለዎት?',
    'Please fill in all fields.': 'እባክዎ ሁሉንም መስኮች ይሙሉ።', 'Please enter a valid Ethiopian phone number, e.g. 0912345678.': 'እባክዎ ትክክለኛ የኢትዮጵያ ስልክ ቁጥር ያስገቡ፣ ለምሳሌ 0912345678።',
    '✓ Account created! You can sign in now.': '✓ መለያ ተከፍቷል! አሁን መግባት ይችላሉ።', '✓ Account created! Check your email to confirm.': '✓ መለያ ተከፍቷል! ለማረጋገጥ ኢሜይልዎን ይመልከቱ።',
    'No account found with that phone number, or the password is wrong.': 'በዚህ ስልክ ቁጥር መለያ አልተገኘም፤ ወይም የይለፍ ቃሉ ትክክል አይደለም።',
    'Opening Telegram...': 'ቴሌግራም በመክፈት ላይ...', 'Telegram sign-in failed.': 'በቴሌግራም መግባት አልተሳካም።', 'Redirecting to Facebook...': 'ወደ ፌስቡክ በመሄድ ላይ...', 'Redirecting to Google...': 'ወደ Google በመሄድ ላይ...',
    'Please enter your email address in the field above first.': 'እባክዎ መጀመሪያ ኢሜይል አድራሻዎን ከላይ ባለው መስክ ያስገቡ።', 'Reset email sent! Check your inbox.': 'የማስተካከያ ኢሜይል ተልኳል! የገቢ መልዕክት ሳጥንዎን ይመልከቱ።',
    'Set New Password': 'አዲስ የይለፍ ቃል ያስቀምጡ', 'Password must be at least 6 characters.': 'የይለፍ ቃል ቢያንስ 6 ፊደላት መሆን አለበት።', 'Passwords do not match.': 'የይለፍ ቃሎቹ አይመሳሰሉም።',
    'Password Updated!': 'የይለፍ ቃል ተቀይሯል!', 'Password updated! Please sign in with your new password.': 'የይለፍ ቃል ተቀይሯል! እባክዎ በአዲሱ የይለፍ ቃል ይግቡ።', 'Done — Sign In Now': 'ተጠናቀቀ — አሁን ይግቡ',
    'Profile Updated!': 'መገለጫ ተዘምኗል!', 'Thank you! Your message has been sent to WanaGebya Support.': 'አመሰግናለሁ! መልዕክትዎ ለዋና ገበያ ድጋፍ ተልኳል።',
    '🛒 Added to your Cart!': '🛒 ወደ ጋሪዎ ታክሏል!', 'This item is already in your Cart!': 'ይህ እቃ አስቀድሞ በጋሪዎ ውስጥ አለ!',
    'Could not open the order form. Please check your connection and try again.': 'የትዕዛዝ ቅጹን መክፈት አልተቻለም። እባክዎ ግንኙነትዎን አይተው እንደገና ይሞክሩ።',
    'Please log in to manage your items.': 'እቃዎችዎን ለማስተዳደር እባክዎ ይግቡ።', 'Go to Login': 'ወደ መግቢያ ሂድ', 'Please sign in to view your items.': 'እቃዎችዎን ለማየት እባክዎ ይግቡ።',
    'Please login first!': 'እባክዎ መጀመሪያ ይግቡ!', 'Please sign in first.': 'እባክዎ መጀመሪያ ይግቡ።', 'Please sign in before posting a listing.': 'ማስታወቂያ ከመለጠፍዎ በፊት እባክዎ ይግቡ።',
    'Session expired.': 'ክፍለ ጊዜው አብቅቷል።', 'Please sign in to save favorites.': 'ተወዳጆችን ለማስቀመጥ እባክዎ ይግቡ።',

    /* ---------- product view / product page ---------- */
    'Seller': 'ሻጭ', 'Seller:': 'ሻጭ፦', 'Specifications': 'መግለጫዎች', 'Description': 'መግለጫ', 'No description provided.': 'መግለጫ አልቀረበም።',
    'Contact seller for availability': 'ስለ ክምችት ሻጩን ያነጋግሩ', 'In Stock': 'ክምችት አለ', 'Out of Stock': 'ክምችት አልቋል', 'Limited Stock': 'ውስን ክምችት',
    'IN STOCK': 'ክምችት አለ', 'OUT OF STOCK': 'ክምችት አልቋል', 'LIMITED STOCK': 'ውስን ክምችት', 'Out of stock': 'ክምችት አልቋል',
    'Double-tap or pinch to zoom': 'ለማጉላት ሁለቴ ይንኩ ወይም በጣቶች ይለጥጡ', 'Share this item': 'ይህን እቃ አጋሩ', 'Call Seller': 'ሻጩን ይደውሉ',
    'Message on Telegram': 'በቴሌግራም ይላኩ', 'Message on WhatsApp': 'በዋትስአፕ ይላኩ', '✓ Link copied to clipboard!': '✓ ሊንክ ተቀድቷል!', '✓ Link copied!': '✓ ሊንክ ተቀድቷል!',
    'Link copied': 'ሊንክ ተቀድቷል', 'Link copied! Share it in Telegram or WhatsApp.': 'ሊንክ ተቀድቷል! በቴሌግራም ወይም በዋትስአፕ ያጋሩ።',
    'Item Not Found': 'እቃው አልተገኘም', 'This listing may have been removed or the link is incorrect.': 'ይህ ማስታወቂያ ተወግዶ ወይም ሊንኩ ትክክል ሳይሆን ይችላል።',
    'Couldn\'t Load This Item': 'ይህን እቃ መጫን አልተቻለም', 'Something went wrong loading this listing. Please try again in a moment.': 'ማስታወቂያውን በመጫን ላይ ስህተት ተፈጥሯል። እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ።',
    'This item is pending approval and not yet visible to the public.': 'ይህ እቃ ፈቃድ በመጠባበቅ ላይ ነው፤ ለሕዝብ እስካሁን አይታይም።', 'This item has been rejected and is not publicly listed.': 'ይህ እቃ ውድቅ ተደርጓል፤ በሕዝብ ዝርዝር ውስጥ አይታይም።',
    'Report this listing': 'ይህን ማስታወቂያ ያሳውቁ', 'Let us know what\'s wrong — our team will review it.': 'ችግሩን ይንገሩን — ቡድናችን ይመለከተዋል።', 'Reason': 'ምክንያት',
    'Scam or Fraud': 'ማጭበርበር', 'Prohibited Item': 'የተከለከለ እቃ', 'Wrong Category': 'ትክክል ያልሆነ ምድብ', 'Duplicate Listing': 'ተደጋጋሚ ማስታወቂያ', 'Offensive Content': 'አጸያፊ ይዘት', 'Already Sold': 'አስቀድሞ ተሽጧል',
    'Details (optional)': 'ዝርዝር (አማራጭ)', 'Anything else we should know?': 'ልናውቀው የሚገባ ሌላ ነገር አለ?', 'Submit Report': 'ሪፖርት ላክ',
    'Please sign in first to report a listing.': 'ማስታወቂያ ለማሳወቅ እባክዎ መጀመሪያ ይግቡ።', 'Something went wrong — please try again.': 'ችግር ተፈጥሯል — እባክዎ እንደገና ይሞክሩ።',
    '✓ Thank you — our team will review this shortly.': '✓ አመሰግናለሁ — ቡድናችን በቅርቡ ይመለከተዋል።', 'Could not update favorites — please try again.': 'ተወዳጆችን ማዘመን አልተቻለም — እባክዎ እንደገና ይሞክሩ።',
    'Check out this': 'ይህን ይመልከቱ', 'on WanaGebya Marketplace!': 'በዋና ገበያ!', 'Check out WanaGebya - The best place to buy & sell in Ethiopia!': 'ዋና ገበያን ይመልከቱ — በኢትዮጵያ ለመግዛትና ለመሸጥ ምርጡ ቦታ!',
    'Check out this awesome find on WanaGebya!': 'በዋና ገበያ ያገኘሁትን ድንቅ እቃ ይመልከቱ!', 'Check out these items I saved on WanaGebya!': 'በዋና ገበያ ያስቀመጥኳቸውን እቃዎች ይመልከቱ!',
    'Brand': 'ብራንድ', 'Model': 'ሞዴል', 'Condition': 'ሁኔታ', 'Color': 'ቀለም', 'RAM': 'ራም', 'Storage': 'ማከማቻ', 'Processor': 'ፕሮሰሰር', 'Processor / CPU': 'ፕሮሰሰር / CPU', 'Graphics / GPU': 'ግራፊክስ / GPU',
    'Screen Size': 'የስክሪን መጠን', 'Display Size': 'የስክሪን መጠን', 'Battery': 'ባትሪ', 'Battery Life': 'የባትሪ ቆይታ', 'Operating System': 'ኦፐሬቲንግ ሲስተም', 'Warranty': 'ዋስትና', 'Network': 'ኔትወርክ', 'SIM Slots': 'የሲም ቦታዎች',
    'Main Camera': 'ዋና ካሜራ', 'Job Type': 'የሥራ ዓይነት', 'Experience Required': 'የሚፈለግ ልምድ', 'Education Level': 'የትምህርት ደረጃ', 'Gender': 'ጾታ', 'Deadline': 'የማመልከቻ ቀነ ገደብ', 'Deadline:': 'የማመልከቻ ቀነ ገደብ፦',
    'Positions Available': 'ክፍት የሥራ ቦታዎች', 'Salary Min': 'ዝቅተኛ ደመወዝ', 'Salary Max': 'ከፍተኛ ደመወዝ', 'Salary': 'ደመወዝ', 'Work Location': 'የሥራ ቦታ', 'Key Skills': 'ቁልፍ ክህሎቶች', 'Company': 'ድርጅት',
    'Service Category': 'የአገልግሎት ምድብ', 'Service Area': 'የአገልግሎት አካባቢ', 'Response Time': 'የምላሽ ጊዜ', 'Pricing Model': 'የዋጋ አወሳሰን', 'Provider Name': 'የአገልግሎት ሰጪ ስም', 'Service Highlights': 'የአገልግሎት ዋና ዋና ነጥቦች',
    'Payment Methods': 'የክፍያ መንገዶች', 'On Request': 'በጥያቄ', 'Per Project': 'በፕሮጀክት', 'Fixed Rate': 'ቋሚ ዋጋ', 'Starting:': 'ከ፦', 'ETB / Month': 'ብር / በወር', '/ month': '/ በወር', '/ project': '/ በፕሮጀክት',
    'Full-Time': 'ሙሉ ጊዜ', 'Part-Time': 'የትርፍ ጊዜ', 'Full Time': 'ሙሉ ጊዜ', 'Part Time': 'የትርፍ ጊዜ', 'Contract': 'ኮንትራት', 'Internship': 'የልምድ ልምምድ', 'Freelance': 'ነጻ ሥራ',
    'OPEN VACANCY': 'ክፍት የሥራ ቦታ', 'AVAILABLE NOW': 'አሁን ይገኛል', 'REASON FOR REJECTION:': 'ውድቅ የተደረገበት ምክንያት፦',
    '--- Specs ---': '--- መግለጫዎች ---', '--- Job Details ---': '--- የሥራ ዝርዝር ---', '--- Service Details ---': '--- የአገልግሎት ዝርዝር ---',
    'Both': 'ሁለቱም', 'Male': 'ወንድ', 'Female': 'ሴት', 'Any': 'ማንኛውም', 'Degree': 'ዲግሪ',

    /* ---------- order form (WanaOrder) ---------- */
    'Send your order': 'ትዕዛዝዎን ይላኩ', 'Fill in your details and the seller will call you to confirm.': 'ዝርዝርዎን ይሙሉ፤ ሻጩ ለማረጋገጥ ይደውልልዎታል።',
    'The seller will contact you to confirm. Don\'t pay before you have seen the item.': 'ሻጩ ለማረጋገጥ ያነጋግርዎታል። እቃውን ሳያዩ አይክፈሉ።',
    'ትዕዛዝን ላክ / Send order': 'ትዕዛዝን ላክ', 'ትዕዛዝ ያስገቡ / Place order': 'ትዕዛዝ ያስገቡ', 'ስም/Name': 'ስም', 'Place order': 'ትዕዛዝ ያስገቡ', 'Seller will confirm': 'ሻጩ ያረጋግጣል',
    '+ negotiable': '+ ዋጋ ይደራደራል', '— price negotiable': '— ዋጋ ይደራደራል', '+ negotiable items': '+ ዋጋ የሚደራደሩ እቃዎች', 'Total:': 'ጠቅላላ፦', 'Total': 'ጠቅላላ', 'Name:': 'ስም፦', 'Phone:': 'ስልክ፦', 'City:': 'ከተማ፦', 'Address:': 'አድራሻ፦',
    'Please enter a phone number the seller can call (9–15 digits). / ትክክለኛ ስልክ ቁጥር ያስገቡ።': 'ሻጩ ሊደውልበት የሚችል ስልክ ቁጥር ያስገቡ (ከ9–15 ዲጂቶች)።',
    'Please fill in all fields marked *. / እባክዎ ሁሉንም ኮከብ (*) ያላቸውን ቦታዎች ይሙሉ።': 'እባክዎ ሁሉንም ኮከብ (*) ያላቸውን ቦታዎች ይሙሉ።',
    'Could not send your order. Please try again, or call the seller. / ትዕዛዙ አልተላከም፤ እባክዎ እንደገና ይሞክሩ ወይም ሻጩን ይደውሉ።': 'ትዕዛዙ አልተላከም፤ እባክዎ እንደገና ይሞክሩ ወይም ሻጩን ይደውሉ።',
    'Send again on WhatsApp': 'በዋትስአፕ እንደገና ይላኩ', 'Send to seller on WhatsApp': 'ለሻጩ በዋትስአፕ ይላኩ', 'WhatsApp seller': 'ሻጩን በዋትስአፕ ያግኙ', 'New order from WanaGebya': 'ከዋና ገበያ አዲስ ትዕዛዝ',
    'Your order was sent': 'ትዕዛዝዎ ተልኳል', 'Almost done': 'ሊጠናቀቅ ነው', 'The seller will call you to confirm your order.': 'ሻጩ ትዕዛዝዎን ለማረጋገጥ ይደውልልዎታል።',
    'We could not save the order on the site, so please send it to the seller on WhatsApp below.': 'ትዕዛዙን በጣቢያው ላይ ማስቀመጥ አልተቻለም፤ እባክዎ ከታች በዋትስአፕ ለሻጩ ይላኩ።',
    'Your items are from': 'እቃዎችዎ ከ', 'sellers. Tap each button to message them.': 'ሻጮች ናቸው። እያንዳንዱን ቁልፍ በመንካት ያናግሯቸው።',
    'These items are out of stock.': 'እነዚህ እቃዎች ክምችት አልቋል።', 'Sending your order to WanaGebya ...': 'ትዕዛዝዎን ወደ ዋና ገበያ በመላክ ላይ...', 'Sending Order to WanaGebya...': 'ትዕዛዝ ወደ ዋና ገበያ በመላክ ላይ...',
    'Order not saved:': 'ትዕዛዙ አልተቀመጠም፦',

    /* ---------- saved / wishlist ---------- */
    '🛒 My Wishlist': '🛒 የምኞት ዝርዝሬ', 'My Wishlist': 'የምኞት ዝርዝሬ', 'My WanaGebya Wishlist': 'የዋና ገበያ የምኞት ዝርዝሬ', 'Your favorite furniture pieces in one place.': 'የሚወዷቸው እቃዎች በአንድ ቦታ።',
    'Clear All': 'ሁሉንም አጽዳ', 'Your cart is empty.': 'ጋሪዎ ባዶ ነው።', 'Start Shopping': 'ግብይት ይጀምሩ', 'Order Summary': 'የትዕዛዝ ማጠቃለያ', 'Items:': 'እቃዎች፦', '| Total:': '| ጠቅላላ፦',
    'Order on Telegram': 'በቴሌግራም ያዝዙ', 'Share List': 'ዝርዝሩን አጋራ', 'Order Sent!': 'ትዕዛዝ ተልኳል!', 'We\'ve received your order and our team will contact you shortly via Telegram/Phone.': 'ትዕዛዝዎን ተቀብለናል፤ ቡድናችን በቴሌግራም ወይም በስልክ በቅርቡ ያነጋግርዎታል።',
    'Clear all saved items?': 'ሁሉንም የተቀመጡ እቃዎች ይጽዱ?', 'Enter your Name:': 'ስምዎን ያስገቡ፦', 'Enter your Phone:': 'ስልክዎን ያስገቡ፦', 'Wishlist error:': 'የምኞት ዝርዝር ስህተት፦',
    'Saved': 'ተቀምጧል', 'No favorites yet': 'ገና ተወዳጅ የለም', 'Items you save will show up here.': 'የሚያስቀምጧቸው እቃዎች እዚህ ይታያሉ።', 'My Favorites': 'ተወዳጆቼ', 'Loading favorites...': 'ተወዳጆች በመጫን ላይ...',

    /* ---------- profile ---------- */
    'Edit Profile': 'መገለጫ አስተካክል', 'Listings': 'ማስታወቂያዎች', 'Saved Items': 'የተቀመጡ እቃዎች', 'Days Active': 'ንቁ ቀናት', 'About Me': 'ስለ እኔ', 'Account Details': 'የመለያ ዝርዝር',
    'Not added': 'አልተጨመረም', 'Member Since': 'አባል የሆኑበት', 'Profile Photo': 'የመገለጫ ፎቶ', 'JPG, PNG or WebP · Max 5MB': 'JPG፣ PNG ወይም WebP · ከፍተኛ 5MB', 'Choose Photo': 'ፎቶ ይምረጡ', 'Bio': 'የግል መግለጫ',
    'No bio added yet. Click "Edit Profile" to introduce yourself!': 'እስካሁን የግል መግለጫ አልተጨመረም። ራስዎን ለማስተዋወቅ "መገለጫ አስተካክል" ይጫኑ!', 'Change photo': 'ፎቶ ቀይር', 'Your full name': 'ሙሉ ስምዎ',
    'Please select a valid image file.': 'እባክዎ ትክክለኛ የምስል ፋይል ይምረጡ።', 'Image must be under 5MB.': 'ምስሉ ከ5MB በታች መሆን አለበት።', '✓ Profile updated successfully!': '✓ መገለጫ በተሳካ ሁኔታ ተዘምኗል!',
    'Tell buyers a little about yourself...': 'ስለራስዎ ለገዢዎች በአጭሩ ይግለጹ...', 'Tell buyers a little about yourself…': 'ስለራስዎ ለገዢዎች በአጭሩ ይግለጹ…',
    'Abebe Bekele': 'አበበ በቀለ', 'e.g. Bole, Addis Ababa': 'ለምሳሌ፦ ቦሌ፣ አዲስ አበባ',

    /* ---------- sell page ---------- */
    'Post New Listing': 'አዲስ ማስታወቂያ ይለጥፉ', 'Product Photos (up to 3, Max 5MB each)': 'የእቃ ፎቶዎች (እስከ 3፣ እያንዳንዱ ከፍተኛ 5MB)', 'Crop': 'ቁረጥ', 'Crop photo': 'ፎቶ ቁረጥ',
    'Item / Listing Title': 'የእቃ / የማስታወቂያ ርዕስ', 'Price / Salary (ETB)': 'ዋጋ / ደመወዝ (ብር)', 'Stock Status': 'የክምችት ሁኔታ', 'Quantity Available': 'የሚገኝ ብዛት', 'Quantity': 'ብዛት',
    '✅ In Stock': '✅ ክምችት አለ', '❌ Out of Stock': '❌ ክምችት አልቋል', '⚠️ Limited Stock': '⚠️ ውስን ክምችት',
    'Item will show as In Stock to buyers.': 'እቃው ለገዢዎች "ክምችት አለ" ተብሎ ይታያል።', 'Item will show as Out of Stock to buyers.': 'እቃው ለገዢዎች "ክምችት አልቋል" ተብሎ ይታያል።',
    'This item will show as Out of Stock to buyers.': 'ይህ እቃ ለገዢዎች "ክምችት አልቋል" ተብሎ ይታያል።', 'Enter remaining quantity above.': 'ከላይ የቀረውን ብዛት ያስገቡ።',
    'Enter remaining quantity above — buyers will see a urgency badge.': 'ከላይ የቀረውን ብዛት ያስገቡ — ገዢዎች የችኮላ ምልክት ያያሉ።',
    'Select Category': 'ምድብ ይምረጡ', 'Specific Specifications': 'ልዩ መግለጫዎች', 'General Description': 'አጠቃላይ መግለጫ', 'Contact Phone': 'የመገናኛ ስልክ', 'Select City / Location ': 'ከተማ ይምረጡ',
    'New': 'አዲስ', 'Refurbished': 'የታደሰ', 'Damage / For Parts': 'የተጎዳ / ለመለዋወጫ', 'We work on order': 'በትዕዛዝ እንሰራለን', 'Brand New': 'አዲስ (ያልተከፈተ)', 'Like New': 'እንደ አዲስ', 'Good Condition': 'ጥሩ ሁኔታ',
    'Fair Condition': 'መካከለኛ ሁኔታ', 'For Parts': 'ለመለዋወጫ', 'Publish Listing': 'ማስታወቂያ ያትሙ', '🎉 Success! Your listing is pending review.': '🎉 ተሳክቷል! ማስታወቂያዎ ግምገማ በመጠበቅ ላይ ነው።',
    'Please select at least one photo.': 'እባክዎ ቢያንስ አንድ ፎቶ ይምረጡ።', 'Crop tool is still loading. Please try again.': 'የመቁረጫ መሣሪያው አሁንም እየተጫነ ነው። እባክዎ እንደገና ይሞክሩ።',
    'Only the first': 'የመጀመሪያዎቹ ብቻ', 'photos are kept. Remove one to add another.': 'ፎቶዎች ይቀራሉ። ሌላ ለመጨመር አንዱን ያስወግዱ።', 'photos max. Remove one to add another.': 'ፎቶዎች ቢበዛ። ሌላ ለመጨመር አንዱን ያስወግዱ።',
    'You can select up to 3 photos. The first one will be used as the main cover photo.': 'እስከ 3 ፎቶዎች መምረጥ ይችላሉ። የመጀመሪያው እንደ ዋና የሽፋን ፎቶ ያገለግላል።',
    'You can select up to 3 photos. The first one will be used as the main cover photo. Tip: tap': 'እስከ 3 ፎቶዎች መምረጥ ይችላሉ። የመጀመሪያው እንደ ዋና የሽፋን ፎቶ ያገለግላል። ጠቃሚ ምክር፦',
    'on a photo so the whole item fits the frame, with the item in the centre.': 'ን ከፎቶ ላይ ይንኩ፤ እቃው በሙሉ በፍሬሙ ውስጥ እና መሃል ላይ እንዲሆን።',
    'You can have up to 3 photos. The first one is the main cover photo.': 'እስከ 3 ፎቶዎች ሊኖሩዎት ይችላል። የመጀመሪያው ዋና የሽፋን ፎቶ ነው።',
    'Adding watermark (': 'ምልክት በመጨመር ላይ (', 'Uploading photo': 'ፎቶ በመጫን ላይ', 'Uploading & Updating...': 'በመጫን እና በማዘመን ላይ...', 'Please keep at least one photo.': 'እባክዎ ቢያንስ አንድ ፎቶ ያቆዩ።',
    'Image removal skipped or failed': 'ምስሉን ማስወገድ አልተሳካም', 'Please check item details.': 'እባክዎ የእቃውን ዝርዝር ያረጋግጡ።',
    'Job / Vacancy Details': 'የሥራ / ክፍት ቦታ ዝርዝር', 'Job Title': 'የሥራ ርዕስ', 'Company / Organization': 'ድርጅት / ተቋም', 'Select type': 'ዓይነት ይምረጡ', 'Industry / Sector': 'ዘርፍ', 'Select industry': 'ዘርፍ ይምረጡ',
    'Accounting & Finance': 'ሒሳብ እና ፋይናንስ', 'IT & Software': 'ቴክኖሎጂ እና ሶፍትዌር', 'Education & Teaching': 'ትምህርት እና ማስተማር', 'Sales & Marketing': 'ሽያጭ እና ግብይት', 'Logistics & Transport': 'ሎጂስቲክስ እና ትራንስፖርት',
    'Hotel & Tourism': 'ሆቴል እና ቱሪዝም', 'NGO / Development': 'መንግሥታዊ ያልሆነ ድርጅት / ልማት', 'No Experience (Fresh)': 'ልምድ አያስፈልግም (አዲስ ተመራቂ)', 'No Experience': 'ልምድ አያስፈልግም',
    '10th / 12th Grade': '10ኛ / 12ኛ ክፍል', 'TVET / Diploma': 'ቴክኒክና ሙያ / ዲፕሎማ', 'Bachelor\'s Degree': 'የመጀመሪያ ዲግሪ', 'Master\'s Degree': 'ሁለተኛ ዲግሪ', 'Not Required': 'አያስፈልግም',
    'Gender Preference': 'የጾታ ምርጫ', 'Any / No Preference': 'ማንኛውም / ምርጫ የለም', 'Number of Positions': 'የቦታዎች ብዛት', 'Application Deadline': 'የማመልከቻ ቀነ ገደብ', 'Salary Range (ETB / month)': 'የደመወዝ ክልል (ብር / በወር)',
    'Salary / Month (ETB)': 'ደመወዝ / በወር (ብር)', 'Leave blank if salary is negotiable': 'ደመወዙ የሚደራደር ከሆነ ባዶ ይተዉ', 'Key Skills / Requirements': 'ቁልፍ ክህሎቶች / መስፈርቶች', 'Tap to select. You can add more in the description.': 'ለመምረጥ ይንኩ። በመግለጫው ውስጥ ተጨማሪ መጨመር ይችላሉ።',
    'Benefits / Perks': 'ጥቅማ ጥቅሞች', 'How to Apply': 'እንዴት ማመልከት', 'Select method': 'መንገድ ይምረጡ', 'Call / WhatsApp': 'ጥሪ / ዋትስአፕ', 'Email CV': 'CV በኢሜይል', 'Walk-in Interview': 'በአካል ቀርቦ ቃለ መጠይቅ', 'Online Application': 'በመስመር ላይ ማመልከቻ',
    'Job / Vacancy Specifications': 'የሥራ / ክፍት ቦታ መግለጫዎች', 'Service Specifications': 'የአገልግሎት መግለጫዎች', 'Furniture Specifications': 'የቤት ዕቃ መግለጫዎች', 'Job Details': 'የሥራ ዝርዝር', 'Service Details': 'የአገልግሎት ዝርዝር',
    'Electrical Work': 'የኤሌክትሪክ ሥራ', 'Tiling & Flooring': 'ሴራሚክ እና ወለል ሥራ', 'Carpentry & Woodwork': 'የእንጨት ሥራ', 'Cleaning Service': 'የጽዳት አገልግሎት', 'Moving & Packing': 'ዕቃ ማጓጓዝ እና ማሸግ', 'Air Conditioning': 'አየር ማቀዝቀዣ',
    'Welding & Metal Work': 'የብየዳ እና ብረታ ብረት ሥራ', 'Web Design': 'የድር ጣቢያ ዲዛይን', 'Graphic Design': 'ግራፊክ ዲዛይን', 'Computer Repair': 'የኮምፒውተር ጥገና', 'Phone Repair': 'የስልክ ጥገና', 'Network Setup': 'የኔትወርክ ዝርጋታ',
    'CCTV Installation': 'የሲሲቲቪ ካሜራ ተከላ', 'Software Development': 'የሶፍትዌር ልማት', 'Private Tutoring': 'የግል ትምህርት', 'Language Classes': 'የቋንቋ ትምህርት', 'Music Lessons': 'የሙዚቃ ትምህርት', 'Driving Instruction': 'የመንጃ ፈቃድ ስልጠና',
    'Skills Training': 'የክህሎት ስልጠና', 'Accounting / Bookkeeping': 'ሒሳብ / መዝገብ አያያዝ', 'Legal Consultation': 'የሕግ ምክር', 'Photography / Videography': 'ፎቶ / ቪዲዮ ቀረጻ', 'Event Planning': 'የዝግጅት ማደራጀት', 'Security Service': 'የጥበቃ አገልግሎት',
    'Hair Salon / Barbershop': 'የፀጉር ቤት / ባርበር', 'Makeup & Styling': 'ሜካፕ እና ስታይሊንግ', 'Massage / Spa': 'ማሳጅ / ስፓ', 'Laundry Service': 'የልብስ ንጽህና አገልግሎት', 'Childcare / Babysitting': 'የሕፃናት እንክብካቤ', 'Elder Care': 'የአረጋውያን እንክብካቤ',
    'Provider / Business Name': 'የአገልግሎት ሰጪ / የንግድ ስም', 'Years of Experience': 'የልምድ ዓመታት', 'Less than 1 Year': 'ከ1 ዓመት በታች', 'Within 1 Hour': 'በ1 ሰዓት ውስጥ', 'Same Day': 'በዚያው ቀን', 'Within 24 Hours': 'በ24 ሰዓት ውስጥ', 'On Appointment': 'በቀጠሮ',
    'Fixed Price': 'ቋሚ ዋጋ', 'Per Hour': 'በሰዓት', 'Per Day': 'በቀን', 'Free Consultation': 'ነጻ ምክር', 'Home Visit / On-site': 'ቤት ድረስ / በቦታው', 'At Our Workshop / Office': 'በወርክሾፕ / በቢሮ', 'Remote / Online': 'በርቀት / በመስመር ላይ',
    'Both On-site & Remote': 'በቦታው እና በርቀት', 'Weekdays Only': 'የሥራ ቀናት ብቻ', 'Weekends Only': 'ቅዳሜና እሁድ ብቻ', 'Every Day': 'በየቀኑ', 'Flexible / By Appointment': 'ተለዋዋጭ / በቀጠሮ', '24/7 Emergency': '24/7 የአደጋ ጊዜ', 'Team Size': 'የቡድን መጠን',
    'Individual (Freelancer)': 'ግለሰብ (ነጻ ሠራተኛ)', 'Company (20+)': 'ድርጅት (20+)', 'Skills / Tools Used': 'የሚጠቀሟቸው ክህሎቶች / መሣሪያዎች', 'Tap badges that apply to your service': 'ለአገልግሎትዎ የሚሆኑትን ምልክቶች ይንኩ', 'Payment Methods Accepted': 'የሚቀበሏቸው የክፍያ መንገዶች',
    'Portfolio / Social Link (optional)': 'የሥራ ናሙና / የማህበራዊ ሚዲያ ሊንክ (አማራጭ)', 'Furniture Details': 'የቤት ዕቃ ዝርዝር', 'Main Gate': 'ዋና በር', 'Kitchen Cabinet': 'የወጥ ቤት ካቢኔ', 'Bed Frame': 'የአልጋ ፍሬም', 'Dining Table': 'የምግብ ጠረጴዛ', 'Office Desk': 'የቢሮ ጠረጴዛ',
    'Color / Finish': 'ቀለም / አጨራረስ', 'Computer / Laptop Specifications': 'የኮምፒውተር / ላፕቶፕ መግለጫዎች', 'Mobile Phone Specifications': 'የሞባይል ስልክ መግለጫዎች', 'Device Specifications': 'የመሣሪያ መግለጫዎች',
    'Select Brand': 'ብራንድ ይምረጡ', 'Processor (CPU)': 'ፕሮሰሰር (CPU)', 'Select CPU': 'CPU ይምረጡ', 'Select RAM': 'ራም ይምረጡ', 'Select Storage': 'ማከማቻ ይምረጡ', 'Select Screen Size': 'የስክሪን መጠን ይምረጡ', 'Graphics (GPU)': 'ግራፊክስ (GPU)', 'Select GPU': 'GPU ይምረጡ',
    'Select OS': 'OS ይምረጡ', 'Intel Integrated': 'Intel የተቀናጀ', 'Key Features': 'ዋና ዋና ባህሪያት', 'Tap to select key features': 'ዋና ዋና ባህሪያትን ለመምረጥ ይንኩ', 'No Warranty': 'ዋስትና የለም', 'Ubuntu / Linux': 'ኡቡንቱ / ሊኑክስ', 'Ubuntu Linux': 'ኡቡንቱ ሊኑክስ', 'No OS (DOS)': 'OS የለም (DOS)', 'No OS': 'OS የለም',
    'Dual Camera': 'ድርብ ካሜራ', 'Triple Camera': 'ሦስት ካሜራ', 'Quad Camera': 'አራት ካሜራ', 'Single SIM': 'አንድ ሲም', 'Dual SIM': 'ሁለት ሲም', 'Dual SIM + eSIM': 'ሁለት ሲም + eSIM', '4G + WiFi Calling': '4G + ዋይፋይ ጥሪ',
    'Available Now': 'አሁን ይገኛል', 'Weekdays': 'የሥራ ቀናት', 'Weekends': 'ቅዳሜና እሁድ', 'Flexible': 'ተለዋዋጭ', 'By Appointment': 'በቀጠሮ', 'Availability': 'ተገኝነት', 'Service Rate (ETB)': 'የአገልግሎት ዋጋ (ብር)',
    'Service Name': 'የአገልግሎት ስም', 'Item Name': 'የእቃ ስም', 'Job Description & Requirements': 'የሥራ መግለጫ እና መስፈርቶች', 'Service Description': 'የአገልግሎት መግለጫ', 'Price (ETB)': 'ዋጋ (ብር)',
    'Computers & Laptops': 'ኮምፒውተሮች እና ላፕቶፖች', 'Desktop Computer': 'ዴስክቶፕ ኮምፒውተር', 'Desktop Computers': 'ዴስክቶፕ ኮምፒውተሮች', 'Mobile Phones': 'ሞባይል ስልኮች', 'Mobile Phone': 'ሞባይል ስልክ',

    /* ---------- categories (fallbacks; the database names are added at runtime) ---------- */
    'Electronics': 'ኤሌክትሮኒክስ', 'Furniture': 'የቤት ዕቃ', 'Fashion': 'ፋሽን', 'Vehicles': 'ተሽከርካሪዎች', 'Property': 'ንብረት', 'Home Supplies': 'የቤት ቁሳቁስ', 'Services': 'አገልግሎቶች', 'Jobs': 'ሥራዎች',
    'Laptops': 'ላፕቶፖች', 'Cars': 'መኪኖች', 'Phones': 'ስልኮች', 'Computer & Phone': 'ኮምፒውተር እና ስልክ', 'Home & Furniture': 'የቤት እና የቤት ዕቃ', 'New / Boxed': 'አዲስ / በሳጥን',

    /* ---------- my items ---------- */
    'Your Posted Items': 'የለጠፏቸው እቃዎች', 'Post New Item': 'አዲስ እቃ ይለጥፉ', 'My Listings': 'ማስታወቂያዎቼ', 'Orders': 'ትዕዛዞች', 'Total Items': 'ጠቅላላ እቃዎች', 'Total Views': 'ጠቅላላ እይታዎች',
    'You haven\'t posted any items yet.': 'እስካሁን ምንም እቃ አልለጠፉም።', 'Sell an Item': 'እቃ ይሽጡ', 'Photos (up to 3)': 'ፎቶዎች (እስከ 3)', '✏️ Edit': '✏️ አስተካክል', '🗑️ Delete': '🗑️ ሰርዝ',
    'Update & Resubmit': 'አዘምን እና እንደገና አስገባ', 'Update Item': 'እቃውን አዘምን', 'Successfully Updated! Your item is back in review.': 'በተሳካ ሁኔታ ተዘምኗል! እቃዎ እንደገና ግምገማ ላይ ነው።',
    'Mark as SOLD? It will show a SOLD badge on the shop.': 'እንደ ተሸጠ ምልክት ይደረግ? በገበያው ላይ "ተሽጧል" ምልክት ይታያል።', 'Permanently delete this item? This cannot be undone.': 'ይህ እቃ ለዘላለም ይሰረዝ? ይህ ተመልሶ አይመለስም።',
    'Are you sure you want to permanently delete this listing?': 'ይህን ማስታወቂያ ለዘላለም መሰረዝ እንደሚፈልጉ እርግጠኛ ነዎት?', 'Item updated!': 'እቃው ተዘምኗል!', 'Success! Item sent for approval.': 'ተሳክቷል! እቃው ለፈቃድ ተልኳል።',
    'Item submitted for approval!': 'እቃው ለፈቃድ ቀርቧል!', 'Post for Approval': 'ለፈቃድ ያቅርቡ', 'Listing Details': 'የማስታወቂያ ዝርዝር', 'Product Image': 'የእቃ ምስል', 'Contact Information': 'የመገናኛ መረጃ',
    'Phone Number (For Calls & WhatsApp)': 'ስልክ ቁጥር (ለጥሪ እና ዋትስአፕ)', 'Product Name (e.g. iPhone 13)': 'የእቃ ስም (ለምሳሌ iPhone 13)', 'Price in ETB': 'ዋጋ በብር', 'Describe the item\'s features or flaws...': 'የእቃውን ባህሪያት ወይም ጉድለቶች ይግለጹ...',
    'No orders yet. When a customer taps': 'እስካሁን ትዕዛዝ የለም። ደንበኛ', 'on your item, it appears here.': 'ን በእቃዎ ላይ ሲነካ እዚህ ይታያል።', 'Mark confirmed': 'እንደተረጋገጠ ምልክት አድርግ', 'Mark delivered': 'እንደደረሰ ምልክት አድርግ',
    'Confirmed': 'ተረጋግጧል', 'Delivered': 'ደርሷል', 'Cancelled': 'ተሰርዟል', 'Pending': 'በመጠባበቅ ላይ', 'Approved': 'ጸድቋል', 'Rejected': 'ውድቅ ተደርጓል', 'Not Required': 'አያስፈልግም',
    'Could not update the order:': 'ትዕዛዙን ማዘመን አልተቻለም፦', 'Error loading items:': 'እቃዎችን በመጫን ላይ ስህተት፦', 'Error updating item:': 'እቃውን በማዘመን ላይ ስህተት፦', 'Error deleting item:': 'እቃውን በመሰረዝ ላይ ስህተት፦',
    'Error loading favorites:': 'ተወዳጆችን በመጫን ላይ ስህተት፦', 'Could not remove favorite:': 'ተወዳጁን ማስወገድ አልተቻለም፦', 'Orders are not available yet. (': 'ትዕዛዞች እስካሁን አይገኙም። (',
    'on WanaGebya.': 'በዋና ገበያ።', 'the item': 'እቃው', 'Subject:': 'ርዕስ፦',


    /* ---------- added after audit ---------- */
    'Add to Cart': 'ወደ ጋሪ ጨምር', 'Listing Received!': 'ማስታወቂያዎ ደርሷል!', 'Your item': 'የእርስዎ እቃ', 'has been sent to our team for review.': 'ለቡድናችን ተልኳል፤ ግምገማ ላይ ነው።',
    'It usually takes less than 2 hours to go live.': 'ብዙ ጊዜ ከ2 ሰዓት ባነሰ ጊዜ ውስጥ ይወጣል።',
    'Camera': 'ካሜራ', 'Display': 'ስክሪን', 'OS': 'ኦፐሬቲንግ ሲስተም', 'Cleaning': 'ጽዳት', 'No Image Attached': 'ምስል አልተያያዘም', 'Monthly (ETB)': 'ወርሃዊ (ብር)', 'Type': 'ዓይነት', 'Experience': 'ልምድ',
    'Education': 'ትምህርት', 'Open': 'ክፍት', 'Required Skills': 'የሚፈለጉ ክህሎቶች', 'Vacancy Qty': 'የክፍት ቦታ ብዛት', 'Hiring Now': 'አሁን እየቀጠርን ነው', 'Apply': 'ያመልክቱ', 'Apply Now': 'አሁን ያመልክቱ',
    'Anything else we should know?': 'ሌላ ልናውቀው የሚገባ ነገር አለ?', 'Provider': 'አገልግሎት ሰጪ', 'Rate': 'ዋጋ', 'Views': 'እይታዎች', 'Posted': 'የተለጠፈው', 'Contact': 'አድራሻ', 'Team': 'ቡድን', 'Skills': 'ክህሎቶች',
    'Benefits': 'ጥቅማ ጥቅሞች', 'Industry': 'ዘርፍ', 'Sector': 'ዘርፍ', 'How to Apply:': 'እንዴት ማመልከት፦', 'Years of Experience:': 'የልምድ ዓመታት፦',
    'Golem Marketplace was born in': 'ጎለም ገበያ የተወለደው በ', 'with a simple goal: to empower local sellers and provide buyers with a verified, easy-to-use platform. We believe that technology should make trade simpler, not more complicated.': 'ቀላል ግብ ይዞ ነው፦ የአገር ውስጥ ሻጮችን ማብቃት እና ለገዢዎች የተረጋገጠ፣ ለመጠቀም ቀላል መድረክ ማቅረብ። ቴክኖሎጂ ንግድን ማወሳሰብ ሳይሆን ማቅለል አለበት ብለን እናምናለን።',
    'By integrating localized features like phone-based communication and manual admin verification, we ensure that every listing on Golem is high-quality and trustworthy.': 'በስልክ ላይ የተመሰረተ ግንኙነት እና በእጅ የአስተዳዳሪ ማረጋገጫ ያሉ አገራዊ ባህሪያትን በማዋሃድ፣ በጎለም ላይ ያለ እያንዳንዱ ማስታወቂያ ጥራቱ የተጠበቀና ታማኝ መሆኑን እናረጋግጣለን።',
    'Describe the item\'s features or flaws...': 'የእቃውን ባህሪያት ወይም ጉድለቶች ይግለጹ...',
    'Chrome OS': 'Chrome OS', 'Hide': 'ደብቅ', 'Show': 'አሳይ', 'Next': 'ቀጣይ', 'Previous': 'ቀዳሚ', 'Submit': 'ላክ', 'Update': 'አዘምን', 'Remove': 'አስወግድ', 'Upload': 'ጫን', 'Reset': 'መልስ', 'Confirm': 'አረጋግጥ',
    'OK': 'እሺ', 'Optional': 'አማራጭ', 'Required': 'ያስፈልጋል', 'Status': 'ሁኔታ', 'Date': 'ቀን', 'Price': 'ዋጋ', 'Title': 'ርዕስ', 'Name': 'ስም', 'Address': 'አድራሻ', 'Notes': 'ማስታወሻ', 'More': 'ተጨማሪ', 'Less': 'ያነሰ',
    'Order': 'ትዕዛዝ', 'Buyer': 'ገዢ', 'Photos': 'ፎቶዎች', 'Photo': 'ፎቶ', 'Specs': 'መግለጫዎች', 'Details': 'ዝርዝር', 'Features': 'ባህሪያት', 'Gallery': 'ማዕከለ ስዕል',


    /* ---------- sell-form options & chips ---------- */
    'Cupboard': 'ቁም ሳጥን', 'Sofa': 'ሶፋ', 'Material': 'ቁሳቁስ', 'Dimensions': 'መጠን', 'Plumbing': 'የቧንቧ ሥራ', 'Painting': 'የቀለም ሥራ', 'Translation': 'ትርጉም', 'Negotiable': 'ድርድር ይቻላል',
    'Licensed': 'ፈቃድ ያለው', 'Insured': 'በኢንሹራንስ የተሸፈነ', 'Certified': 'የተመሰከረለት', 'Free Estimate': 'ነጻ ግምት', 'Warranty Given': 'ዋስትና ይሰጣል', 'Materials Included': 'ቁሳቁስ ተካቷል',
    'Equipment Provided': 'መሣሪያ ይቀርባል', 'Portfolio Available': 'የሥራ ናሙና አለ', 'References Available': 'ማጣቀሻ አለ', 'Cash': 'በጥሬ ገንዘብ', 'Telebirr': 'ቴሌብር', 'CBE Birr': 'ሲቢኢ ብር', 'Amole': 'አሞሌ',
    'Bank Transfer': 'የባንክ ዝውውር', 'Credit Card': 'ክሬዲት ካርድ', 'Volunteer': 'በጎ ፈቃደኛ', 'On-site': 'በቦታው', 'Remote': 'በርቀት', 'Hybrid': 'ድብልቅ', 'Engineering': 'ምህንድስና', 'Healthcare': 'ጤና አገልግሎት',
    'Construction': 'ግንባታ', 'Government': 'መንግሥት', 'PhD': 'ፒኤችዲ', 'MS Office': 'MS Office', 'Excel': 'ኤክሴል', 'Accounting Software': 'የሒሳብ ሶፍትዌር', 'English': 'እንግሊዝኛ', 'Amharic': 'አማርኛ',
    'Driving License': 'መንጃ ፈቃድ', 'Customer Service': 'የደንበኞች አገልግሎት', 'Communication': 'ግንኙነት', 'Leadership': 'አመራር', 'Teamwork': 'የቡድን ሥራ', 'Research': 'ምርምር', 'Transportation': 'ትራንስፖርት',
    'Lunch Allowance': 'የምሳ አበል', 'Health Insurance': 'የጤና መድን', 'Annual Leave': 'ዓመታዊ ፈቃድ', 'Pension': 'ጡረታ', 'Bonus': 'ጉርሻ', 'Training': 'ሥልጠና', 'Housing Allowance': 'የቤት አበል',
    'Senior Accountant': 'ከፍተኛ ሒሳብ ሠራተኛ', 'MDF / Solid Wood': 'MDF / ጠንካራ እንጨት', 'Dark Oak': 'ጥቁር ኦክ', 'Midnight Black': 'ጥቁር', 'Black': 'ጥቁር', 'White': 'ነጭ', 'Silver': 'ብር', 'Gold': 'ወርቅ', 'Blue': 'ሰማያዊ', 'Red': 'ቀይ', 'Green': 'አረንጓዴ', 'Grey': 'ግራጫ', 'Gray': 'ግራጫ',
    't.me/myservice or instagram.com/...': 't.me/myservice ወይም instagram.com/...',

    /* ---------- about page ---------- */
    'Start Selling': 'መሸጥ ይጀምሩ', 'Connecting Ethiopia': 'ኢትዮጵያን ማገናኘት', 'The smartest, safest, and fastest way to buy and sell in the heart of Africa.': 'በአፍሪካ ልብ ለመግዛትና ለመሸጥ ብልህ፣ ደህንነቱ የተጠበቀ እና ፈጣን መንገድ።',
    'Our Mission': 'ተልዕኳችን', 'Why Choose Golem?': 'ለምን ጎለምን ይመርጣሉ?', 'Verified Listings': 'የተረጋገጡ ማስታወቂያዎች', 'Every item is manually checked by our team before it goes live.': 'እያንዳንዱ እቃ ከመለጠፉ በፊት በቡድናችን በእጅ ይረጋገጣል።',
    'Fast & Direct': 'ፈጣን እና ቀጥተኛ', 'Skip the middleman. Contact sellers directly via phone or Telegram.': 'መካከለኛውን ይዝለሉ። ሻጮችን በስልክ ወይም በቴሌግራም በቀጥታ ያነጋግሩ።',
    'Mobile First': 'ለሞባይል የተሰራ', 'Designed to work perfectly on your phone, wherever you are in Ethiopia.': 'በኢትዮጵያ በማንኛውም ቦታ ሆነው በስልክዎ ላይ በሚገባ እንዲሰራ ተዘጋጅቷል።'
  };

  /* Known words that appear inside longer, mixed strings (kept to whole words). */
  var MONTHS = { Jan: 'ጃንዋሪ', Feb: 'ፌብሩዋሪ', Mar: 'ማርች', Apr: 'ኤፕሪል', May: 'ሜይ', Jun: 'ጁን', Jul: 'ጁላይ', Aug: 'ኦገስት', Sep: 'ሴፕቴምበር', Sept: 'ሴፕቴምበር', Oct: 'ኦክቶበር', Nov: 'ኖቬምበር', Dec: 'ዲሴምበር' };

  /* ---------- helpers ---------- */
  var LOW = {};
  function rebuildLow() { LOW = {}; for (var k in AM) { if (Object.prototype.hasOwnProperty.call(AM, k)) LOW[k.toLowerCase()] = AM[k]; } }
  rebuildLow();

  function isAm() { try { return localStorage.getItem('wg_lang') === 'am'; } catch (e) { return false; } }
  function hasLatin(s) { return /[A-Za-z]{2,}|e\.g\./i.test(s); }

  function lookup(core) {
    if (Object.prototype.hasOwnProperty.call(AM, core)) return AM[core];
    var l = core.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(LOW, l)) return LOW[l];
    return null;
  }

  function ordinalGen(n) { return n + 'ኛ ትውልድ'; }

  /* regex patterns: [regex, function(match) -> string] */
  var PATTERNS = [
    [/^([\d,\.]+)\s*ETB$/i, function (m) { return m[1] + ' ብር'; }],
    [/^ETB\s*([\d,\.]+)$/i, function (m) { return m[1] + ' ብር'; }],
    [/^(Min|Max) e\.g\.\s*(.*)$/i, function (m) { return (m[1].toLowerCase() === 'min' ? 'ዝቅተኛ ' : 'ከፍተኛ ') + 'ለምሳሌ፦ ' + m[2]; }],
    [/^e\.g\.\s*(.*)$/i, function (m) { return 'ለምሳሌ፦ ' + (tr(m[1]) || m[1]); }],
    [/^(\d+) left$/i, function (m) { return m[1] + ' ቀርተዋል'; }],
    [/^(\d+) Slots? Active$/i, function (m) { return m[1] + ' ንቁ ቦታዎች'; }],
    [/^(\d+) Years?$/i, function (m) { return m[1] + ' ዓመት'; }],
    [/^(\d+)\+ Years$/i, function (m) { return m[1] + '+ ዓመት'; }],
    [/^(\d+[–\-]\d+) Years$/i, function (m) { return m[1] + ' ዓመት'; }],
    [/^(\d+) Months?$/i, function (m) { return m[1] + ' ወር'; }],
    [/^(\d+) Days?$/i, function (m) { return m[1] + ' ቀን'; }],
    [/^(\d+[–\-]\d+) Days$/i, function (m) { return m[1] + ' ቀን'; }],
    [/^(\d+[–\-+]\d*\+?) Hours?$/i, function (m) { return m[1] + ' ሰዓት'; }],
    [/^(\d+) Hours?$/i, function (m) { return m[1] + ' ሰዓት'; }],
    [/^(\d+\+) Hours$/i, function (m) { return m[1] + ' ሰዓት'; }],
    [/^Up to (\d+) hrs?$/i, function (m) { return 'እስከ ' + m[1] + ' ሰዓት'; }],
    [/^(\d+)(?:st|nd|rd|th) Gen$/i, function (m) { return ordinalGen(m[1]); }],
    [/^(\d+[–\-]\d+) People$/i, function (m) { return m[1] + ' ሰዎች'; }],
    [/^(\d+) Photos?$/i, function (m) { return m[1] + ' ፎቶ'; }],
    [/^Qty (\d+)\s*·?$/i, function (m) { return 'ብዛት ' + m[1] + ' ·'; }],
    [/^Qty (\d+) · (.*)$/i, function (m) { return 'ብዛት ' + m[1] + ' · ' + (tr(m[2]) || m[2]); }],
    [/^· Only (\d+) left$/i, function (m) { return '· ' + m[1] + ' ብቻ ቀርተዋል'; }],
    [/^Only (\d+) left$/i, function (m) { return m[1] + ' ብቻ ቀርተዋል'; }],
    [/^(\d+) in stock$/i, function (m) { return m[1] + ' በክምችት'; }],
    [/^© (\d{4}) (?:WanaGebya|Golem) Marketplace\.\s*All rights reserved\.$/i, function (m) { return '© ' + m[1] + ' ዋና ገበያ። መብቱ በህግ የተጠበቀ ነው።'; }],
    [/^© (\d{4}) Golem Marketplace\. Proudly developed in Addis Ababa\.$/i, function (m) { return '© ' + m[1] + ' ጎለም ገበያ። በአዲስ አበባ በኩራት የተሰራ።'; }],
    [/^(\d+)\s*(?:views?)$/i, function (m) { return m[1] + ' እይታ'; }],
    [/^Seller:\s*(.*)$/i, function (m) { return 'ሻጭ፦ ' + (tr(m[1]) || m[1]); }],
    [/^Sold by\s+(.*)$/i, function (m) { return 'የሸጠው፦ ' + m[1]; }],
    [/^Posted\s+(.*)$/i, function (m) { return 'የተለጠፈው፦ ' + (tr(m[1]) || m[1]); }],
    [/^(\d+) items?$/i, function (m) { return m[1] + ' እቃ'; }],
    [/^Total:\s*(.*)$/i, function (m) { return 'ጠቅላላ፦ ' + (tr(m[1]) || m[1]); }],
    [/^Items:\s*(.*)$/i, function (m) { return 'እቃዎች፦ ' + m[1]; }],
    [/^Error:\s*(.*)$/i, function (m) { return 'ስህተት፦ ' + m[1]; }],
    [/^Failed to send message:\s*(.*)$/i, function (m) { return 'መልዕክት መላክ አልተሳካም፦ ' + m[1]; }],
    [/^Failed to delete user:\s*(.*)$/i, function (m) { return 'ተጠቃሚውን መሰረዝ አልተሳካም፦ ' + m[1]; }],
    [/^Order not saved:\s*(.*)$/i, function (m) { return 'ትዕዛዙ አልተቀመጠም፦ ' + m[1]; }],
    [/^Could not update the order:\s*(.*)$/i, function (m) { return 'ትዕዛዙን ማዘመን አልተቻለም፦ ' + m[1]; }],
    [/^Error (?:loading|updating|deleting) (items?|favorites):\s*(.*)$/i, function (m) { return 'ስህተት፦ ' + m[2]; }],
    [/^Google sign-in failed:\s*(.*)$/i, function (m) { return 'በGoogle መግባት አልተሳካም፦ ' + m[1]; }],
    [/^Facebook sign-in failed:\s*(.*)$/i, function (m) { return 'በፌስቡክ መግባት አልተሳካም፦ ' + m[1]; }],
    [/^✓ Welcome to WanaGebya,\s*(.*?)(?:!.*)?$/i, function (m) { return '✓ ወደ ዋና ገበያ እንኳን በደህና መጡ፣ ' + m[1] + '! መለያዎ ዝግጁ ነው።'; }],
    [/^"(.+)" is over 5MB and was skipped\.$/i, function (m) { return '"' + m[1] + '" ከ5MB በላይ ስለሆነ ተዘሏል።'; }],
    [/^(.+) is over 5MB and was skipped\.$/i, function (m) { return m[1] + ' ከ5MB በላይ ስለሆነ ተዘሏል።'; }],
    [/^Adding watermark \((\d+)\/(\d+)\)\.{0,3}…?$/i, function (m) { return 'ምልክት በመጨመር ላይ (' + m[1] + '/' + m[2] + ')…'; }],
    [/^Uploading photo (\d+)(?:\/| of )(\d+)\.{0,3}…?$/i, function (m) { return 'ፎቶ በመጫን ላይ ' + m[1] + '/' + m[2] + '…'; }],
    [/^Are you sure you want to permanently delete (.*)\?$/i, function (m) { return m[1] + ' ለዘላለም መሰረዝ እንደሚፈልጉ እርግጠኛ ነዎት?'; }],
    [/^Hello Admin, I have a question about my rejected item on WanaGebya:\s*(.*)$/i, function (m) { return 'ሰላም አስተዳዳሪ፣ በዋና ገበያ ስለ ውድቅ የተደረገው እቃዬ ጥያቄ አለኝ፦ ' + m[1]; }],
    [/^Your items are from (\d+) sellers\.?(.*)$/i, function (m) { return 'እቃዎችዎ ከ' + m[1] + ' ሻጮች ናቸው። እያንዳንዱን ቁልፍ በመንካት ያናግሯቸው።'; }],
    [/^(\d+) sellers\. Tap each button to message them\.$/i, function (m) { return m[1] + ' ሻጮች ናቸው። እያንዳንዱን ቁልፍ በመንካት ያናግሯቸው።'; }],
    [/^([A-Z][a-z]{2,4})\.? (\d{1,2}),? (\d{4}),? (\d{1,2}):(\d{2})\s*(AM|PM)$/, function (m) {
      var mo = MONTHS[m[1]]; if (!mo) return null; return mo + ' ' + m[2] + '፣ ' + m[3] + ' ' + m[4] + ':' + m[5] + (m[6] === 'AM' ? ' ጠዋት' : ' ከሰዓት');
    }],
    [/^([A-Z][a-z]{2,4})\.? (\d{1,2}),? (\d{4})$/, function (m) { var mo = MONTHS[m[1]]; if (!mo) return null; return mo + ' ' + m[2] + '፣ ' + m[3]; }]
  ];

  var tr; // forward ref
  tr = function (text) {
    if (text == null) return null;
    var s = String(text);
    var lead = (s.match(/^\s*/) || [''])[0], trail = (s.match(/\s*$/) || [''])[0];
    var core = s.slice(lead.length, s.length - trail.length).replace(/\s+/g, ' ').replace(/[\u2018\u2019]/g, "'");
    if (!core || !hasLatin(core)) return null;
    var out = lookup(core);
    if (out == null) {
      for (var i = 0; i < PATTERNS.length; i++) {
        var m = core.match(PATTERNS[i][0]);
        if (m) { var r = PATTERNS[i][1](m); if (r) { out = r; break; } }
      }
    }
    if (out == null) {
      /* "Label: value" → translate the label, keep or translate the value */
      var mm = core.match(/^([^:\n]{2,45}):\s*(.*)$/);
      if (mm) {
        var lab = lookup(mm[1]);
        if (lab != null) { var val = mm[2]; out = lab.replace(/[፦:]\s*$/, '') + '፦ ' + (val ? (tr(val) || val) : ''); out = out.replace(/\s+$/, ''); }
      }
    }
    if (out == null) {
      /* "a, b" / "a — b" / "a · b" / "a / b": translate pieces that are known words (places, labels) */
      var parts = core.split(/(\s*[,·—|]\s*)/);
      if (parts.length > 1) {
        var changed = false;
        for (var j = 0; j < parts.length; j += 2) {
          var p = lookup(parts[j]) || (function () { for (var k = 0; k < PATTERNS.length; k++) { var q = parts[j].match(PATTERNS[k][0]); if (q) return PATTERNS[k][1](q); } return null; })();
          if (p != null) { parts[j] = p; changed = true; }
        }
        if (changed) out = parts.join('');
      }
    }
    return out == null ? null : lead + out + trail;
  };

  /* ---------- DOM translation ---------- */
  var textOrig = new WeakMap();   // text node -> original English
  var textOut = new WeakMap();    // text node -> text we wrote
  var attrOrig = new WeakMap();   // element -> {attr: {en, am}}
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1, PRE: 1, SVG: 1, TITLE: 1 };
  var ATTRS = ['placeholder', 'title', 'aria-label'];

  function skipEl(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      if (SKIP_TAGS[e.tagName]) return true;
      if (e.id === 'langText' || e.getAttribute('translate') === 'no' || e.classList.contains('notranslate') || e.isContentEditable) return true;
      if (e.hasAttribute('data-no-am')) return true;
    }
    return false;
  }

  /* An element the page itself labels with data-am: if it still shows English and data-am is
     Amharic, swap them the same way the page's own language toggle does. */
  function legacySwap(el) {
    if (!el || !el.hasAttribute || !el.hasAttribute('data-am')) return false;
    if (el.tagName === 'OPTION' || el.children.length) return false;
    var am = el.getAttribute('data-am'), cur = (el.textContent || '').trim();
    if (!am || !/[\u1200-\u137F]/.test(am) || /[\u1200-\u137F]/.test(cur) || !hasLatin(cur)) return false;
    el.textContent = am; el.setAttribute('data-am', cur); return true;
  }

  function markEnglishOnParent(node, en) {
    var p = node.parentElement; if (!p) return;
    if ((p.tagName === 'OPTION' || p.classList.contains('pill')) && !p.hasAttribute('data-en')) {
      p.setAttribute('data-en', en.trim());
      if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', en.trim());
    }
  }

  function doText(node) {
    var p = node.parentElement; if (!p || skipEl(p)) return;
    var v = node.nodeValue;
    if (textOut.has(node) && textOut.get(node) === v) return;   // our own write
    if (p.hasAttribute('data-am')) { legacySwap(p); return; }   // the page's own data-am labels manage themselves
    var out = tr(v);
    if (out != null && out !== v) {
      markEnglishOnParent(node, v);
      textOrig.set(node, v); textOut.set(node, out); node.nodeValue = out;
    }
  }

  function skipAttrEl(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      if (e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.tagName === 'NOSCRIPT' || e.hasAttribute('data-no-am') || e.getAttribute('translate') === 'no' || e.classList.contains('notranslate')) return true;
    }
    return false;
  }
  function doAttrs(el) {
    if (skipAttrEl(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i]; if (!el.hasAttribute(a)) continue;
      var v = el.getAttribute(a), rec = attrOrig.get(el) || {};
      if (rec[a] && rec[a].am === v) continue;
      var am = el.getAttribute('data-am-' + a);
      var out = (a === 'placeholder' && el.hasAttribute('data-am-placeholder')) ? null : tr(v);
      if (out != null && out !== v) { rec[a] = { en: v, am: out }; attrOrig.set(el, rec); el.setAttribute(a, out); }
    }
    if (el.tagName === 'INPUT' && /^(submit|button)$/i.test(el.type) && el.value) {
      var o2 = tr(el.value); if (o2 != null && o2 !== el.value) { var r2 = attrOrig.get(el) || {}; r2.value = { en: el.value, am: o2 }; attrOrig.set(el, r2); el.value = o2; }
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || skipEl(root)) return;
    doAttrs(root);
    if (root.hasAttribute && root.hasAttribute('data-am')) legacySwap(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else { if (SKIP_TAGS[n.tagName]) { /* skip subtree quickly by not descending */ } doAttrs(n); if (n.hasAttribute('data-am')) legacySwap(n); }
    }
  }

  function restore() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) {
        if (textOut.has(n) && textOut.get(n) === n.nodeValue && textOrig.has(n)) { n.nodeValue = textOrig.get(n); textOut.delete(n); }
      } else {
        var rec = attrOrig.get(n);
        if (rec) {
          for (var a in rec) {
            if (a === 'value') { if (n.value === rec.value.am) n.value = rec.value.en; }
            else if (n.getAttribute(a) === rec[a].am) n.setAttribute(a, rec[a].en);
          }
          attrOrig.delete(n);
        }
      }
    }
  }

  var pending = [], scheduled = false, observer = null, busy = false;
  function flush() {
    scheduled = false;
    if (!isAm()) { pending = []; return; }
    var list = pending; pending = [];
    busy = true;
    try { for (var i = 0; i < list.length; i++) { var x = list[i]; if (x.isConnected !== false) walk(x); } } finally { busy = false; }
  }
  function queue(n) { pending.push(n); if (!scheduled) { scheduled = true; (window.requestAnimationFrame || setTimeout)(flush); } }

  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver(function (muts) {
      if (!isAm()) return;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) queue(m.addedNodes[j]); }
        else if (m.type === 'characterData') queue(m.target);
        else if (m.type === 'attributes') queue(m.target);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['value', 'data-am']) });
  }

  function refresh() {
    if (!document.body) return;
    if (isAm()) { walk(document.body); startObserver(); } else { restore(); }
  }

  /* ---------- native dialogs ---------- */
  function wrapDialog(name) {
    var orig = window[name]; if (typeof orig !== 'function' || orig.__wgAm) return;
    var f = function (msg, def) {
      if (isAm() && typeof msg === 'string') { var t = tr(msg); if (t != null) msg = t; else { msg = translateLines(msg); } }
      return orig.call(window, msg, def);
    };
    f.__wgAm = true; window[name] = f;
  }
  function translateLines(msg) {
    if (msg.indexOf('\n') < 0) return msg;
    return msg.split('\n').map(function (l) { return tr(l) || l; }).join('\n');
  }

  /* After the page's own language switch runs, re-sync. */
  function hookToggle() {
    var t = window.toggleLanguage; if (typeof t !== 'function' || t.__wgAm) return;
    var f = function () { var r = t.apply(this, arguments); setTimeout(refresh, 0); return r; };
    f.__wgAm = true; window.toggleLanguage = f;
  }

  function init() {
    wrapDialog('alert'); wrapDialog('confirm'); wrapDialog('prompt');
    hookToggle();
    refresh();
    setTimeout(hookToggle, 800); setTimeout(refresh, 400); setTimeout(refresh, 1500);
    window.addEventListener('storage', function (e) { if (e.key === 'wg_lang') refresh(); });
  }

  window.WanaAm = {
    tr: function (s) { var r = tr(s); return r == null ? s : r; },
    add: function (map) { if (!map) return; for (var k in map) { if (k && map[k]) AM[k] = map[k]; } rebuildLow(); if (isAm()) refresh(); },
    refresh: refresh, isAm: isAm
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
