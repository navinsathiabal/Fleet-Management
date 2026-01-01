/**
 * Quick Order Test Script
 * Copy and paste this into the browser console
 */

fetch('http://localhost:5000/api/orders')
    .then(r => r.json())
    .then(orders => {
        console.log(`📦 Found ${orders.length} total orders`);

        const order = orders.find(o => o.order_state === 'CREATED' || o.order_state === 'ACCEPTED');

        if (!order) {
            throw new Error('❌ No CREATED or ACCEPTED orders found. Use order-api-simulator.js to create orders.');
        }

        console.log(`✅ Processing order ${order.order_id} (${order.order_state})`);

        if (order.order_state === 'CREATED') {
            console.log('   → Accepting order...');
            return fetch(`http://localhost:5000/api/orders/${order.order_id}/accept`, { method: 'POST' })
                .then(() => order.order_id);
        }
        return order.order_id;
    })
    .then(orderId => {
        console.log('   → Marking order as ready...');
        return fetch(`http://localhost:5000/api/orders/${orderId}/mark-ready`, { method: 'POST' })
            .then(r => r.json());
    })
    .then(result => {
        if (result.assigned) {
            console.log('✅ Order assigned to agent immediately!');
        } else {
            console.log('⚠️ No agents available - order queued');
            console.log('💡 Order will auto-assign when an agent completes a delivery');
        }

        // Show fleet stats
        return fetch('http://localhost:5000/api/fleet/stats').then(r => r.json());
    })
    .then(stats => {
        console.log('\n📊 Fleet Status:');
        console.log(`   Available agents: ${stats.available_agents}`);
        console.log(`   Busy agents: ${stats.busy_agents}`);
        console.log(`   Active deliveries: ${stats.total_active_deliveries}`);
    })
    .catch(error => {
        console.error('❌ Error:', error.message);
    });
