import React from 'react';
import ListEditor from './ListEditor';
import FreeTextForm from './FreeTextForm';
import IssnForm from './IssnForm';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { rtlRender, act, fireEvent, waitFor } from 'test-utils';

const defaultProps = {
    className: 'testClass', // : PropTypes.string,
    searchKey: { value: 'value', order: 'order' }, // : PropTypes.object.isRequired,
    isValid: jest.fn(), // PropTypes.func,
    disabled: false, // PropTypes.bool,
    onChange: jest.fn(), // PropTypes.func,
    formComponent: jest.fn(props => (
        <div data-testid="form-component" {...(!!props.disabled ? { disabled: 'disabled' } : {})} />
    )),
    inputField: jest.fn(props => <div data-testid="input-field" className={props.className} />),
    hideReorder: false,
    distinctOnly: false,
    errorText: '',
    listEditorId: 'test',
    scrollList: false,
    scrollListHeight: 250,
    maxCount: 0,
};

const addItemsToList = ({ items, getByTestId, assertCount = true }) => {
    const expectedCount = items.length;
    items.forEach(item => {
        act(() => {
            fireEvent.change(getByTestId('test-input'), { target: { value: item } });
        });
        act(() => {
            fireEvent.click(getByTestId('test-add'));
        });
    });

    assertCount && expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(expectedCount);
};

function setup(testProps = {}, renderer = rtlRender) {
    const props = {
        ...defaultProps,
        scrollList: testProps.scrollList || false,
        scrollListHeight: testProps.scrollListHeight || 250,
        ...testProps,
    };
    return renderer(<ListEditor {...props} />);
}

describe('ListEditor tests', () => {
    it('should render full component with a defined className', () => {
        const { container, getByTestId } = setup({ className: 'requiredField' });
        expect(getByTestId('test-list-editor')).toHaveClass('requiredField');
        expect(getByTestId('form-component')).not.toHaveAttribute('disabled');
        expect(container).toMatchSnapshot();
    });

    it('should render full component as disabled', () => {
        const { container, getByTestId } = setup({ disabled: true });
        expect(getByTestId('test-list-editor')).toHaveClass('testClass');
        expect(getByTestId('form-component')).toHaveAttribute('disabled');
        expect(container).toMatchSnapshot();
    });

    it('should delete all items from a list', async () => {
        const { getByTestId } = setup({ formComponent: FreeTextForm });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(0);
        addItemsToList({ items: ['one', 'two', 'three'], getByTestId });

        act(() => {
            fireEvent.click(getByTestId('delete-all-test'));
        });
        await waitFor(() => expect(getByTestId('test-delete-all')).toBeInTheDocument());
        act(() => {
            fireEvent.click(getByTestId('confirm-test-delete-all'));
        });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(0);
    });

    it('should move down an item', () => {
        const { container, getByTestId } = setup({ formComponent: FreeTextForm });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(0);
        addItemsToList({ items: ['one', 'two', 'three'], getByTestId });

        expect(getByTestId('test-list-row-1')).toHaveTextContent('two');
        act(() => {
            fireEvent.click(getByTestId('test-list-row-1-move-down'));
        });
        expect(getByTestId('test-list-row-1')).toHaveTextContent('three');

        expect(container).toMatchSnapshot();
    });

    it('should move up an item', () => {
        const { container, getByTestId } = setup({ formComponent: FreeTextForm });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(0);
        addItemsToList({ items: ['one', 'two', 'three'], getByTestId });

        expect(getByTestId('test-list-row-1')).toHaveTextContent('two');
        act(() => {
            fireEvent.click(getByTestId('test-list-row-1-move-up'));
        });
        expect(getByTestId('test-list-row-1')).toHaveTextContent('one');

        expect(container).toMatchSnapshot();
    });

    it('should render input value as itemList', () => {
        const { container } = setup({
            name: 'test',
            value: [
                {
                    rek_value: 'test 1',
                },
                {
                    rek_value: 'test 2',
                },
            ],
            searchKey: {
                order: 'rek_order',
                value: 'rek_value',
            },
        });

        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(2);
        expect(container).toMatchSnapshot();
    });

    it('should render input value as itemList for List', () => {
        const { container } = setup({
            name: 'test',
            value: [
                {
                    rek_value: 'test 1',
                },
                {
                    rek_value: 'test 2',
                },
            ],
            searchKey: {
                order: 'rek_order',
                value: 'rek_value',
            },
        });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(2);
        expect(container).toMatchSnapshot();
    });

    it('should process incomplete props without error', () => {
        const { container } = setup({
            name: 'test',
        });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(0);
        expect(container).toMatchSnapshot();
    });

    it('should add item with key and set state', () => {
        const { container, getByTestId } = setup({
            maxCount: 5,
            distinctOnly: true,
            locale: {
                row: {},
                form: {},
                header: {},
            },
            formComponent: props => (
                <div>
                    <Button
                        data-testid="test-button"
                        onClick={() =>
                            props.onAdd({
                                key: 'test',
                                value: 'test',
                            })
                        }
                    />
                </div>
            ),
        });
        expect(container).toMatchSnapshot();
        act(() => {
            fireEvent.click(getByTestId('test-button'));
        });

        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(1);
        expect(getByTestId('test-list-row-0')).toHaveTextContent('test');

        expect(container).toMatchSnapshot();
    });

    it('should add an item with id and set state', () => {
        const { container, getByTestId } = setup({
            maxCount: 5,
            distinctOnly: true,
            locale: {
                row: {},
                form: {},
                header: {},
            },
            formComponent: props => (
                <div>
                    <Button
                        data-testid="test-button"
                        onClick={() =>
                            props.onAdd({
                                id: 'test',
                                value: 'test',
                            })
                        }
                    />
                </div>
            ),
        });
        expect(container).toMatchSnapshot();
        act(() => {
            fireEvent.click(getByTestId('test-button'));
        });

        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(1);
        expect(getByTestId('test-list-row-0')).toHaveTextContent('test');

        expect(container).toMatchSnapshot();
    });

    it('should call default input normaliser function', () => {
        const { container, getByTestId } = setup({
            locale: {},
            formComponent: props => (
                <div>
                    <Button
                        data-testid="test-button"
                        onClick={jest.fn(() => expect(props.normalize('test')).toBe('test'))}
                    />
                </div>
            ),
        });
        expect(container).toMatchSnapshot();
        act(() => {
            fireEvent.click(getByTestId('test-button'));
        });
    });

    it('should call given onChange only when `items` change', () => {
        const onChangeFn = jest.fn();
        const { rerender, getByTestId } = setup({
            maxCount: 5,
            distinctOnly: true,
            locale: {
                row: {},
                form: {},
                header: {},
            },
            onChange: onChangeFn,
            formComponent: props => (
                <div>
                    <Button
                        data-testid="test-button"
                        onClick={() =>
                            props.onAdd({
                                id: 'test',
                                value: 'test',
                            })
                        }
                    />
                </div>
            ),
        });
        expect(onChangeFn).toHaveBeenCalledTimes(0);

        act(() => {
            fireEvent.click(getByTestId('test-button'));
        });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(1);
        expect(getByTestId('test-list-row-0')).toHaveTextContent('test');
        expect(onChangeFn).toHaveBeenCalledTimes(1);

        setup({ onChange: onChangeFn }, rerender);
        expect(onChangeFn).toHaveBeenCalledTimes(1);
    });

    it('Should render a list of many items in a scrollable HTML div', () => {
        const { container, getByTestId } = setup({
            scrollList: true,
            scrollListHeight: 250,
            formComponent: FreeTextForm,
        });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(0);
        addItemsToList({
            items: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
            getByTestId,
        });
        expect(getByTestId('test-list')).toHaveStyle(
            'width: 100%; height: 250px; overflow-x: hidden; overflow-y: scroll;',
        );
        expect(container).toMatchSnapshot();
    });

    it('Should render a list of many items inline 1', () => {
        const { container, getByTestId } = setup({
            scrollList: false,
            scrollListHeight: 250,
            formComponent: FreeTextForm,
        });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(0);
        addItemsToList({
            items: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
            getByTestId,
        });
        expect(getByTestId('test-list')).not.toHaveStyle(
            'width: 100%; height: 250px; overflow-x: hidden; overflow-y: scroll;',
        );
        expect(container).toMatchSnapshot();
    });

    it('Should render a list of many items inline 2', () => {
        const { container, getByTestId } = setup({
            scrollList: false,
            formComponent: FreeTextForm,
        });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(0);
        addItemsToList({
            items: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
            getByTestId,
        });
        expect(getByTestId('test-list')).not.toHaveStyle(
            'width: 100%; height: 250px; overflow-x: hidden; overflow-y: scroll;',
        );
        expect(container).toMatchSnapshot();
    });

    it('should update an item with selected index', () => {
        const { container, getByTestId } = setup({
            canEdit: true,
            formComponent: FreeTextForm,
        });
        expect(document.querySelector('[data-testid=test-list]').childElementCount).toEqual(0);
        addItemsToList({
            items: ['one', 'two', 'three'],
            getByTestId,
        });
        act(() => {
            fireEvent.click(getByTestId('test-list-row-1-edit'));
        });
        addItemsToList({
            items: ['four'],
            getByTestId,
            assertCount: false,
        });
        expect(getByTestId('test-list-row-1')).toHaveTextContent('four');
        expect(container).toMatchSnapshot();
    });

    it('should update an issn with selected index', () => {
        const { container, getByTestId } = setup({
            canEdit: true,
            formComponent: IssnForm,
            rowItemTemplate: entry => <Typography variant="body2">{entry.item.key}</Typography>,
        });

        addItemsToList({
            items: ['1234-1234', '1234-1111'],
            getByTestId,
        });
        act(() => {
            fireEvent.click(getByTestId('test-list-row-1-edit'));
        });
        addItemsToList({
            items: ['1234-2222'],
            getByTestId,
            assertCount: false,
        });
        expect(getByTestId('test-list-row-1')).toHaveTextContent('1234-2222');

        expect(container).toMatchSnapshot();
    });

    describe('adding, editing and removing items', () => {
        const listCount = () => document.querySelector('[data-testid=test-list]').childElementCount;
        const toValue = items => items.map(item => ({ value: item }));
        const lastChange = onChange => onChange.mock.calls[onChange.mock.calls.length - 1][0];
        const listFrom = onChange => lastChange(onChange).map(entry => entry.value);

        const setupWithForm = (testProps = {}) => {
            const form = { current: null };
            const FormStub = props => {
                form.current = props;
                return <div data-testid="form-component" />;
            };
            const onChange = jest.fn();
            const utils = setup({
                formComponent: FormStub,
                onChange,
                canEdit: true,
                ...(testProps.items ? { name: 'test', value: toValue(testProps.items) } : {}),
                ...testProps,
            });
            return {
                ...utils,
                form,
                onChange,
                add: item =>
                    act(() => {
                        form.current.onAdd(item);
                    }),
                edit: index =>
                    act(() => {
                        fireEvent.click(utils.getByTestId(`test-list-row-${index}-edit`));
                    }),
            };
        };

        it('should add a string item to the list', () => {
            const { add, onChange } = setupWithForm();
            expect(listCount()).toEqual(0);
            add('one');
            expect(listCount()).toEqual(1);
            expect(lastChange(onChange)).toEqual([{ value: 'one', order: 1 }]);
        });

        it('should add an object item to the list', () => {
            const { add, onChange } = setupWithForm();
            add({ id: 'test', value: 'test value' });
            expect(listCount()).toEqual(1);
            expect(listFrom(onChange)).toEqual([{ id: 'test', value: 'test value' }]);
        });

        it('should update an object item in the list', () => {
            const { add, edit, form, onChange } = setupWithForm();
            add({ id: 'test', value: 'test value' });
            expect(form.current.itemIndexSelectedToEdit).toBeNull();

            edit(0);
            expect(form.current.itemIndexSelectedToEdit).toEqual(0);
            expect(form.current.itemSelectedToEdit).toEqual({ id: 'test', value: 'test value' });

            add({ id: 'test', value: 'testing value' });
            expect(listCount()).toEqual(1);
            expect(listFrom(onChange)).toEqual([{ id: 'test', value: 'testing value' }]);
            expect(form.current.itemIndexSelectedToEdit).toBeNull();
        });

        it('should update the key of an item with a key when a string is submitted for edit', () => {
            const { add, edit, onChange } = setupWithForm();
            add({ id: 'test', key: 'key', value: 'test value' });
            edit(0);
            add('newKey');
            expect(listCount()).toEqual(1);
            expect(listFrom(onChange)).toEqual([{ id: 'test', key: 'newKey', value: 'test value' }]);
        });

        it('should replace a string item when a string is submitted for edit', () => {
            const { add, edit, onChange } = setupWithForm({ items: ['one', 'two'] });
            edit(1);
            add('three');
            expect(listFrom(onChange)).toEqual(['one', 'three']);
        });

        it('should not add more items than maxCount and should disable the form when it is reached', () => {
            const { add, form } = setupWithForm({ maxCount: 1 });
            expect(form.current.disabled).toBeFalsy();
            add('one');
            expect(listCount()).toEqual(1);
            expect(form.current.disabled).toBe(true);
            add('two');
            expect(listCount()).toEqual(1);
        });

        it('should not add an empty item to the list', () => {
            const { add, onChange } = setupWithForm();
            add(undefined);
            add(null);
            add('');
            expect(listCount()).toEqual(0);
            expect(onChange).not.toHaveBeenCalled();
        });

        it('should delete an item from the list', async () => {
            const { getByTestId, onChange } = setupWithForm({ items: ['one', 'two', 'three'] });
            expect(listCount()).toEqual(3);
            act(() => {
                fireEvent.click(getByTestId('test-list-row-0-delete'));
            });
            await waitFor(() => expect(getByTestId('confirm-test-list-row-0-delete')).toBeInTheDocument());
            act(() => {
                fireEvent.click(getByTestId('confirm-test-list-row-0-delete'));
            });
            expect(listCount()).toEqual(2);
            expect(listFrom(onChange)).toEqual(['two', 'three']);
        });

        it('should add pipe separated text as individual items, trimmed to maxCount', () => {
            const { add, onChange } = setupWithForm({ maxCount: 5 });
            add('one');
            expect(listCount()).toEqual(1);
            add('two|three|four');
            expect(listCount()).toEqual(4);
            add('two|three|four||five||');
            expect(listCount()).toEqual(5);
            expect(listFrom(onChange)).toEqual(['one', 'two', 'three', 'four', 'two']);
        });

        it('should add every pipe separated item when there is no maxCount', () => {
            const { add, onChange } = setupWithForm();
            add('one|two||three|');
            expect(listFrom(onChange)).toEqual(['one', 'two', 'three']);
        });

        it('should set the item to edit index', () => {
            const { edit, form } = setupWithForm({ items: ['one', 'two', 'three'] });
            edit(1);
            expect(form.current.itemIndexSelectedToEdit).toEqual(1);
            expect(form.current.itemSelectedToEdit).toEqual('two');
        });

        describe('with distinctOnly', () => {
            it('should not add a duplicate item with the same "key"', () => {
                const { add } = setupWithForm({
                    distinctOnly: true,
                    items: [
                        { key: '1234-1234', value: 'one' },
                        { key: '1234-1111', value: 'two' },
                    ],
                });
                add({ key: '1234-1234', value: 'another' });
                expect(listCount()).toEqual(2); // dupe not added
                add({ key: '1234-1235', value: 'three' });
                expect(listCount()).toEqual(3);
            });

            it('should not add a duplicate item with the same "id"', () => {
                const { add } = setupWithForm({
                    distinctOnly: true,
                    items: [
                        { id: 1234, value: 'test' },
                        { id: 2345, value: 'testing' },
                    ],
                });
                add({ id: 1234, value: 'test' });
                expect(listCount()).toEqual(2); // dupe not added
                add({ id: 1235, value: 'testing testing' });
                expect(listCount()).toEqual(3);
            });

            it('should not add a duplicate item with the same text', () => {
                const { add } = setupWithForm({ distinctOnly: true, items: ['test', 'testing'] });
                add('test');
                expect(listCount()).toEqual(2); // dupe not added
                add('testing testing');
                expect(listCount()).toEqual(3);
            });

            it('should add an edited item with the same "id" but a different "value"', () => {
                const { add, edit, onChange } = setupWithForm({
                    distinctOnly: true,
                    items: [
                        { id: 1234, value: 'test' },
                        { id: 2345, value: 'testing' },
                    ],
                });
                add({ id: 1234, value: 'test' });
                expect(listCount()).toEqual(2); // dupe not added
                edit(1);
                add({ id: 2345, value: 'testing testing' });
                expect(listCount()).toEqual(2);
                expect(listFrom(onChange)).toEqual([
                    { id: 1234, value: 'test' },
                    { id: 2345, value: 'testing testing' },
                ]);
            });

            it('should add an edited item with the same "key" but a different "value"', () => {
                const { add, edit, onChange } = setupWithForm({
                    distinctOnly: true,
                    items: [
                        { key: 'http://www.test.com', value: 'test site' },
                        { key: 'http://www.testing.com', value: 'testing site' },
                    ],
                });
                add({ key: 'http://www.test.com', value: 'test site' });
                expect(listCount()).toEqual(2); // dupe not added
                edit(0);
                add({ key: 'http://www.test.com', value: 'test link' });
                expect(listCount()).toEqual(2);
                expect(listFrom(onChange)).toEqual([
                    { key: 'http://www.test.com', value: 'test link' },
                    { key: 'http://www.testing.com', value: 'testing site' },
                ]);
            });
        });

        describe('onAddItem', () => {
            it('should be called with the new state and fall back to it when nothing is returned', () => {
                const onAddItem = jest.fn();
                const item = { key: 'http://www.test.com', value: 'test link' };
                const { add, onChange } = setupWithForm({ distinctOnly: true, onAddItem });
                add(item);
                expect(onAddItem).toHaveBeenCalledWith({ itemList: [item] });
                expect(listFrom(onChange)).toEqual([item]);
            });

            it('should apply the state it returns', () => {
                const onAddItem = jest.fn(state => ({ ...state, itemList: [...state.itemList].sort() }));
                const { add, onChange } = setupWithForm({ onAddItem, items: ['b', 'c'] });
                add('a');
                expect(listFrom(onChange)).toEqual(['a', 'b', 'c']);
            });

            it('should apply an itemIndexSelectedToEdit it returns', () => {
                const onAddItem = jest.fn(state => ({ ...state, itemIndexSelectedToEdit: 0 }));
                const { add, form } = setupWithForm({ onAddItem });
                add('one');
                expect(form.current.itemIndexSelectedToEdit).toEqual(0);
            });
        });
    });

    it('should use default values for optional props that are omitted', () => {
        const onChange = jest.fn();
        const form = { current: null };
        const FormStub = props => {
            form.current = props;
            return <div data-testid="form-component" />;
        };
        const { getByTestId } = rtlRender(
            <ListEditor formComponent={FormStub} listEditorId="test" onChange={onChange} />,
        );
        ['a', 'b', 'c', 'd', 'e', 'f'].forEach(item =>
            act(() => {
                form.current.onAdd(item);
            }),
        );

        // default searchKey, no maxCount limit, and the default (non-scrolling) list
        expect(onChange).toHaveBeenLastCalledWith(
            ['a', 'b', 'c', 'd', 'e', 'f'].map((item, index) => ({ rek_value: item, rek_order: index + 1 })),
        );
        expect(form.current.disabled).toBeFalsy();
        expect(form.current.required).toBe(false);
        expect(getByTestId('test-list')).not.toHaveStyle('overflow-y: scroll');
        // reordering is available by default
        expect(getByTestId('test-list-row-1-move-up')).toBeInTheDocument();
        // not editable by default
        expect(document.querySelector('[data-testid=test-list-row-1-edit]')).not.toBeInTheDocument();
        // default normalizer leaves the input untouched
        expect(form.current.normalize('test')).toBe('test');
    });

    describe('syncing with the value prop', () => {
        const items = ['one', 'two'];
        const valueFor = list => list.map(item => ({ value: item }));
        const listCount = () => document.querySelector('[data-testid=test-list]').childElementCount;

        it('should render the value without a name and without calling onChange on mount', () => {
            const onChange = jest.fn();
            const { getByTestId } = setup({ onChange, value: valueFor(items) });
            expect(listCount()).toEqual(2);
            expect(getByTestId('test-list-row-1')).toHaveTextContent('two');
            expect(onChange).not.toHaveBeenCalled();
        });

        it('should replace the list when the value prop changes and tell the parent', () => {
            const onChange = jest.fn();
            const { rerender, getByTestId } = setup({ onChange, name: 'test', value: valueFor(items) });
            expect(listCount()).toEqual(2);

            setup({ onChange, name: 'test', value: valueFor(['three']) }, rerender);
            expect(listCount()).toEqual(1);
            expect(getByTestId('test-list-row-0')).toHaveTextContent('three');
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onChange).toHaveBeenCalledWith([{ value: 'three', order: 1 }]);
        });

        it('should empty the list when the value prop becomes empty', () => {
            const { rerender } = setup({ name: 'test', value: valueFor(items) });
            setup({ name: 'test', value: undefined }, rerender);
            expect(listCount()).toEqual(0);
        });

        it('should keep the list when the parent echoes back the value emitted by onChange', () => {
            const Parent = () => {
                const [value, setValue] = React.useState([]);
                return (
                    <>
                        <button data-testid="reset" onClick={() => setValue([])} />
                        <ListEditor
                            {...defaultProps}
                            name="test"
                            value={value}
                            onChange={setValue}
                            formComponent={FreeTextForm}
                        />
                    </>
                );
            };
            const { getByTestId } = rtlRender(<Parent />);
            addItemsToList({ items: ['one', 'two', 'three'], getByTestId });
            expect(getByTestId('test-list-row-2')).toHaveTextContent('three');

            // a genuine external change after the echo is still applied
            act(() => {
                fireEvent.click(getByTestId('reset'));
            });
            expect(listCount()).toEqual(0);
        });

        it('should keep items added locally while the value prop has not changed', () => {
            const { getByTestId } = setup({ name: 'test', value: [], formComponent: FreeTextForm });
            addItemsToList({ items: ['one', 'two'], getByTestId });
            expect(getByTestId('test-list-row-1')).toHaveTextContent('two');
        });

        it('should not rebuild items from the echoed value when the transform loses information', () => {
            const form = { current: null };
            const FormStub = props => {
                form.current = props;
                return <div data-testid="form-component" />;
            };
            const Parent = () => {
                const [value, setValue] = React.useState([]);
                return (
                    <ListEditor
                        {...defaultProps}
                        name="test"
                        value={value}
                        onChange={setValue}
                        formComponent={FormStub}
                        // only the key survives the round trip through the parent
                        transformFunction={(searchKey, item, index) => ({
                            [searchKey.value]: item.key,
                            [searchKey.order]: index + 1,
                        })}
                    />
                );
            };
            const { getByTestId } = rtlRender(<Parent />);
            act(() => {
                form.current.onAdd({ key: 'k1', value: 'v1' });
            });
            // the row still renders the original object (its value), not the echoed key
            expect(getByTestId('test-list-row-0')).toHaveTextContent('v1');
        });

        it('should not call onChange again when an unrelated prop changes', () => {
            const onChange = jest.fn();
            const { rerender } = setup({ onChange, name: 'test', value: valueFor(items) });
            setup({ onChange, name: 'test', value: valueFor(items), disabled: true }, rerender);
            expect(onChange).not.toHaveBeenCalled();
        });
    });
});
