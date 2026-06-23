import "./List.css";

/**
 * @typedef {'primary'|'success'|'danger'|'warning'|'info'} ListColor
 * @typedef {'sm'|'md'|'lg'} ListIconSize
 * @typedef {'default'|'active'|'done'} ListNumState
 * @typedef {'live'|'ping'|'blink'} ListDotAnimation
 * @typedef {'fade-in'|'slide-up'|'slide-left'} ListItemAnimation
 *
 * @typedef {object} ListItemDef
 * @property {React.ReactNode}    label
 * @property {React.ReactNode}    [desc]
 * @property {React.ReactNode}    [end]
 * @property {React.ReactNode}    [icon]
 * @property {ListColor}          [iconColor]
 * @property {ListIconSize}       [iconSize='md']
 * @property {ListColor}          [dotColor]
 * @property {ListDotAnimation}   [dotAnimation]    - 'live' | 'ping' | 'blink'
 * @property {ListNumState}       [numState]        - 'default' | 'active' | 'done'
 * @property {ListItemAnimation}  [animation]       - item entry animation
 * @property {number}             [animationDelay]  - ms delay for stagger
 * @property {boolean}            [disabled]
 * @property {Function}           [onClick]
 */

/**
 * List
 *
 * @param {object}        props
 * @param {ListItemDef[]} props.items
 * @param {'dot'|'number'|'icon'|'none'} [props.markerType='none']
 * @param {ListColor}     [props.markerColor]
 * @param {ListIconSize}  [props.iconSize='md']
 * @param {ListItemAnimation} [props.animation]     - applies to all items
 * @param {number}        [props.staggerDelay=60]   - ms between each item
 * @param {boolean}       [props.hover=false]
 * @param {boolean}       [props.compact=false]
 * @param {boolean}       [props.flush=false]
 * @param {string}        [props.className]
 */
export function List({
    items = [],
    markerType = "none",
    markerColor,
    iconSize = "md",
    animation,
    staggerDelay = 60,
    hover = false,
    compact = false,
    flush = false,
    className = "",
    ...rest
}) {
    const Tag = markerType === "number" ? "ol" : "ul";

    const cls = [
        "list",
        hover && "list-hover",
        compact && "list-compact",
        flush && "list-flush",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <Tag className={cls} role="list" {...rest}>
            {items.map((item, i) => (
                <ListItem
                    key={i}
                    index={i + 1}
                    markerType={markerType}
                    markerColor={item.dotColor ?? item.iconColor ?? markerColor}
                    iconSize={item.iconSize ?? iconSize}
                    animation={item.animation ?? animation}
                    animationDelay={item.animationDelay ?? i * staggerDelay}
                    {...item}
                />
            ))}
        </Tag>
    );
}

/**
 * ListItem — standalone use supported
 */
export function ListItem({
    label,
    desc,
    end,
    icon,
    iconColor,
    iconSize = "md",
    dotColor,
    dotAnimation,
    numState = "default",
    markerType = "none",
    markerColor,
    animation,
    animationDelay,
    index,
    disabled = false,
    onClick,
    className = "",
    style,
    ...rest
}) {
    const color = dotColor ?? iconColor ?? markerColor;

    const itemCls = [
        "list-item",
        animation && `list-item-${animation}`,
        disabled && "list-item-disabled",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    const itemStyle = {
        ...style,
        ...(animationDelay != null ? { animationDelay: `${animationDelay}ms` } : {}),
    };

    const CheckIcon = () => (
        <svg
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ width: 12, height: 12 }}
        >
            <polyline points="2 7 5.5 10.5 12 3.5" />
        </svg>
    );

    const renderMarker = () => {
        if (markerType === "dot") {
            const dotCls = [
                "list-dot",
                color && `list-dot-${color}`,
                dotAnimation && `list-dot-${dotAnimation}`,
            ]
                .filter(Boolean)
                .join(" ");

            return (
                <span className="list-item-marker">
                    <span className={dotCls} aria-hidden="true" />
                </span>
            );
        }

        if (markerType === "number") {
            const numCls = [
                "list-num",
                numState === "active" && "list-num-active",
                numState === "done" && "list-num-done",
            ]
                .filter(Boolean)
                .join(" ");

            return (
                <span className="list-item-marker">
                    <span className={numCls} aria-hidden="true">
                        {numState === "done" ? <CheckIcon /> : index}
                    </span>
                </span>
            );
        }

        if (markerType === "icon" && icon) {
            const iconCls = [
                "list-icon",
                iconSize === "sm" && "list-icon-sm",
                iconSize === "lg" && "list-icon-lg",
                color && `list-icon-${color}`,
            ]
                .filter(Boolean)
                .join(" ");

            return (
                <span className="list-item-marker">
                    <span className={iconCls} aria-hidden="true">
                        {icon}
                    </span>
                </span>
            );
        }

        return null;
    };

    return (
        <li
            className={itemCls}
            style={itemStyle}
            onClick={!disabled ? onClick : undefined}
            {...rest}
        >
            {renderMarker()}

            <span className="list-item-content">
                <span className="list-item-label">{label}</span>
                {desc && <span className="list-item-desc">{desc}</span>}
            </span>

            {end && <span className="list-item-end">{end}</span>}
        </li>
    );
}

export default List;