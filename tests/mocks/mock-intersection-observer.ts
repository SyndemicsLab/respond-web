class MockIntersectionObserver {
    constructor(callback, options = {}) {
        this.callback = callback;
        this.options = options;
        this.root = options.root ?? null;
        this.rootMargin = options.rootMargin ?? "0px";
        this.thresholds = [].concat(options.threshold ?? 0);
        this.elements = new Set();
        MockIntersectionObserver.instances.push(this);
    }

    observe(el) {
        this.elements.add(el);
        // Fire immediately as "visible" so components gated on isIntersecting render
        this.trigger([el], { isIntersecting: true });
    }

    unobserve(el) {
        this.elements.delete(el);
    }

    disconnect() {
        this.elements.clear();
    }

    takeRecords() {
        return [];
    }

    // Test helpers
    trigger(targets = [...this.elements], overrides = {}) {
        const entries = targets.map((target) => ({
            target,
            isIntersecting: true,
            intersectionRatio: 1,
            boundingClientRect: target.getBoundingClientRect?.(),
            intersectionRect: target.getBoundingClientRect?.(),
            rootBounds: null,
            time: Date.now(),
            ...overrides,
        }));
        this.callback(entries, this);
    }
}
MockIntersectionObserver.instances = [];

globalThis.IntersectionObserver = MockIntersectionObserver;
globalThis.IntersectionObserverEntry = class IntersectionObserverEntry {
    constructor(init = {}) {
        Object.assign(this, init);
    }
};
